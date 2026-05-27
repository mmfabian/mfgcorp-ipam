import os
import json
import boto3
from moto import mock_aws
from app import handler  # Import your Lambda logic

# Ensure the environment variable matches what app.py expects
os.environ['TABLE_NAME'] = 'mfgcorp-ipam-table'

@mock_aws
def run_tests():
    """ Sets up a fake DynamoDB environment and runs API tests """
    print("=== STARTING LOCAL IPAM TESTS ===\n")
    
    # 1. Setup the Mock DynamoDB Table in RAM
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
    print("[*] Mock DynamoDB Table Created\n")

    # 2. Test: Create a Subnet (POST /subnets)
    create_subnet_event = {
        "requestContext": {
            "http": {"method": "POST", "path": "/subnets"}
        },
        "body": json.dumps({
            "network_cidr": "10.0.50.0/24",
            "vlan_id": "50",
            "description": "Server VLAN"
        }),
        "queryStringParameters": {}
    }
    
    print("--- Test 1: POST /subnets ---")
    response = handler(create_subnet_event, None)
    print(f"Status Code: {response['statusCode']}")
    print(f"Body: {json.loads(response['body'])}\n")

    # 3. Test: Allocate an IP Address (POST /ips)
    allocate_ip_event = {
        "requestContext": {
            "http": {"method": "POST", "path": "/ips"}
        },
        "body": json.dumps({
            "network_cidr": "10.0.50.0/24",
            "ip_address": "10.0.50.10",
            "device_name": "Web-Server-01",
            "mac_address": "AA:BB:CC:DD:EE:FF"
        }),
        "queryStringParameters": {}
    }
    
    print("--- Test 2: POST /ips ---")
    response = handler(allocate_ip_event, None)
    print(f"Status Code: {response['statusCode']}")
    print(f"Body: {json.loads(response['body'])}\n")

    # 4. Test: Get IPs for the Subnet (GET /ips?subnet=10.0.50.0/24)
    get_ips_event = {
        "requestContext": {
            "http": {"method": "GET", "path": "/ips"}
        },
        "queryStringParameters": {
            "subnet": "10.0.50.0/24"
        }
    }
    
    print("--- Test 3: GET /ips?subnet=10.0.50.0/24 ---")
    response = handler(get_ips_event, None)
    print(f"Status Code: {response['statusCode']}")
    print(f"Body: {json.dumps(json.loads(response['body']), indent=2)}\n")

if __name__ == "__main__":
    run_tests()
