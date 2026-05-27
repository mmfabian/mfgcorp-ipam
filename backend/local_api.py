import os
import json
from flask import Flask, request
from flask_cors import CORS
import boto3
from moto import mock_aws

# Import your actual AWS Lambda logic!
from app import handler

# 1. Initialize the Flask Bridge
api = Flask(__name__)
CORS(api) # Allows React (localhost:5173) to talk to this server (localhost:5000)

os.environ['TABLE_NAME'] = 'mfgcorp-ipam-table'

# 2. Boot up the Mock AWS Environment
mock = mock_aws()
mock.start()

print("[*] Initializing In-Memory DynamoDB...")
dynamodb = boto3.client('dynamodb', region_name='us-west-2')
dynamodb.create_table(
    TableName=os.environ['TABLE_NAME'],
    KeySchema=[
        {'AttributeName': 'PK', 'KeyType': 'HASH'},
        {'AttributeName': 'SK', 'KeyType': 'RANGE'}
    ],
    AttributeDefinitions=[
        {'AttributeName': 'PK', 'AttributeType': 'S'},
        {'AttributeName': 'SK', 'AttributeType': 'S'}
    ],
    BillingMode='PAY_PER_REQUEST'
)

# 3. Pre-seed the database so your React app has data to load
table = boto3.resource('dynamodb', region_name='us-west-2').Table(os.environ['TABLE_NAME'])
tenant_id = "TENANT#ORG-12345"

table.put_item(Item={
    'PK': tenant_id, 'SK': 'SUBNET#10.0.50.0/24', 
    'VLAN_ID': '50', 'Description': 'Server VLAN'
})
table.put_item(Item={
    'PK': tenant_id, 'SK': 'SUBNET#192.168.1.0/24', 
    'VLAN_ID': '10', 'Description': 'Guest WiFi'
})

# 4. The "API Gateway" Catch-All Route
@api.route('/<path:path>', methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'])
def api_gateway_proxy(path):
    # Format the Flask request to look exactly like an AWS API Gateway event
    event = {
        "requestContext": {
            "http": {
                "method": request.method,
                "path": f"/{path}"
            }
        },
        # ADD 'DELETE' TO THIS LIST SO THE CIDR BLOCK IS PASSED TO LAMBDA
        "body": request.get_data(as_text=True) if request.method in ['POST', 'PUT', 'DELETE'] else "{}",
        "queryStringParameters": request.args.to_dict()
    }

    # Pass the event to your Lambda handler
    lambda_response = handler(event, None)

    # Format the Lambda response back for the browser
    return api.response_class(
        response=lambda_response['body'],
        status=lambda_response['statusCode'],
        mimetype='application/json'
    )

if __name__ == '__main__':
    print("\n🚀 MFG Corp IPAM Bridge Server Running!")
    print("Listening for React requests on http://127.0.0.1:5000\n")
    # use_reloader=False prevents moto from glitching by starting twice
    api.run(port=5000, debug=True, use_reloader=False)
