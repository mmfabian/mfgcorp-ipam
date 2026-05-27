import os
import json
import boto3
from boto3.dynamodb.conditions import Key

dynamodb = boto3.resource('dynamodb')
table_name = os.environ.get('TABLE_NAME', 'mfgcorp-ipam-table')
table = dynamodb.Table(table_name)

class DecimalEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, float):
            return str(obj)
        return super(DecimalEncoder, self).default(obj)

def handler(event, context):
    http_method = event['requestContext']['http']['method']
    path = event['requestContext']['http']['path']
    query_params = event.get('queryStringParameters', {}) or {}
    
    print(f"--> Incoming Request: {http_method} {path}")
    
    tenant_id = "TENANT#ORG-12345"
    
    try:
        # --- ROUTER LOGIC ---
        
        if http_method == 'OPTIONS':
            return build_response(200, {"message": "CORS preflight successful"})
            
        # SUBNET ROUTES
        elif http_method == 'POST' and path == '/subnets':
            body = json.loads(event.get('body', '{}'))
            return put_subnet(tenant_id, body)

        elif http_method == 'PUT' and path == '/subnets':
            body = json.loads(event.get('body', '{}'))
            return put_subnet(tenant_id, body)

        elif http_method == 'DELETE' and path == '/subnets':
            body = json.loads(event.get('body', '{}'))
            return delete_subnet(tenant_id, body.get('network_cidr'))
            
        elif http_method == 'GET' and path == '/subnets':
            return get_subnets(tenant_id)
            
        # IP ROUTES
        elif http_method == 'POST' and path == '/ips':
            body = json.loads(event.get('body', '{}'))
            return allocate_ip(tenant_id, body)
            
        elif http_method == 'DELETE' and path == '/ips':
            body = json.loads(event.get('body', '{}'))
            return delete_ip(tenant_id, body.get('network_cidr'), body.get('ip_address'))
            
        elif http_method == 'GET' and path == '/ips':
            subnet = query_params.get('subnet')
            if not subnet:
                return build_response(400, {"message": "Missing 'subnet' param"})
            return get_ips(tenant_id, subnet)
            
        # --- TRUNK ROUTES ---
        elif http_method == 'POST' and path == '/trunks':
            body = json.loads(event.get('body', '{}'))
            return put_trunk(tenant_id, body)

        elif http_method == 'PUT' and path == '/trunks':
            body = json.loads(event.get('body', '{}'))
            return put_trunk(tenant_id, body)

        elif http_method == 'DELETE' and path == '/trunks':
            body = json.loads(event.get('body', '{}'))
            return delete_trunk(tenant_id, body.get('trunk_id'))

        elif http_method == 'GET' and path == '/trunks':
            return get_trunks(tenant_id)

        # --- DHCP SCOPE ROUTES ---
        elif http_method == 'POST' and path == '/scopes':
            body = json.loads(event.get('body', '{}'))
            return put_scope(tenant_id, body)

        elif http_method == 'PUT' and path == '/scopes':
            body = json.loads(event.get('body', '{}'))
            return put_scope(tenant_id, body)

        elif http_method == 'DELETE' and path == '/scopes':
            body = json.loads(event.get('body', '{}'))
            return delete_scope(tenant_id, body.get('scope_id'))

        elif http_method == 'GET' and path == '/scopes':
            return get_scopes(tenant_id)

        # 404 FALLBACK
        else:
            print(f" [!] Route not found: {http_method} {path}")
            return build_response(404, {"message": f"Route {http_method} {path} not found"})

    # MISSING BLOCK ADDED HERE
    except Exception as e:
        print(f" [!] Error processing request: {str(e)}")
        return build_response(500, {"message": str(e)})


# --- CONTROLLER FUNCTIONS ---

def delete_ip(tenant_id, network_cidr, ip_address):
    if not network_cidr or not ip_address:
        return build_response(400, {"message": "network_cidr and ip_address are required to delete"})

    table.delete_item(
        Key={
            'PK': tenant_id,
            'SK': f"IP#{network_cidr}#{ip_address}"
        }
    )
    print(f"--> Deallocated IP: {ip_address} from {network_cidr}")
    return build_response(200, {"message": "IP deallocated successfully"})

def put_subnet(tenant_id, body):
    network_cidr = body.get('network_cidr')
    if not network_cidr:
        return build_response(400, {"message": "network_cidr is required"})

    item = {
        'PK': tenant_id,
        'SK': f"SUBNET#{network_cidr}",
        'VLAN_ID': body.get('vlan_id', '1'),
        'Description': body.get('description', 'New Subnet'),
        'Gateway': body.get('gateway', ''),
        'DhcpOptId': body.get('dhcp_opt_id', 'DEFAULT')
    }
    
    table.put_item(Item=item)
    print(f"--> Saved Subnet: {item['SK']}")
    return build_response(201, {"message": "Subnet saved successfully", "data": item})

def delete_subnet(tenant_id, network_cidr):
    if not network_cidr:
        return build_response(400, {"message": "network_cidr is required to delete"})

    # 1. Find all child IP addresses belonging to this subnet
    ip_response = table.query(
        KeyConditionExpression=Key('PK').eq(tenant_id) & Key('SK').begins_with(f"IP#{network_cidr}#")
    )
    
    # 2. Delete the IPs to prevent orphaned records
    for item in ip_response.get('Items', []):
        table.delete_item(Key={'PK': tenant_id, 'SK': item['SK']})
        print(f"--> Deleted Orphaned IP: {item['SK']}")

    # 3. Delete the parent Subnet record
    table.delete_item(
        Key={
            'PK': tenant_id,
            'SK': f"SUBNET#{network_cidr}"
        }
    )
    
    print(f"--> Deleted Subnet: SUBNET#{network_cidr}")
    return build_response(200, {"message": "Subnet and associated IPs deleted successfully"})

def get_subnets(tenant_id):
    response = table.query(
        KeyConditionExpression=Key('PK').eq(tenant_id) & Key('SK').begins_with('SUBNET#')
    )
    return build_response(200, {"count": len(response.get('Items', [])), "subnets": response.get('Items', [])})

def allocate_ip(tenant_id, body):
    network_cidr = body.get('network_cidr')
    ip_address = body.get('ip_address')
    
    if not network_cidr or not ip_address:
        return build_response(400, {"message": "Both 'network_cidr' and 'ip_address' are required"})

    item = {
        'PK': tenant_id,
        'SK': f"IP#{network_cidr}#{ip_address}",
        'Status': body.get('status', 'Active'),
        'Device': body.get('device_name', 'Unknown'),
        'MAC': body.get('mac_address', '00:00:00:00:00:00'),
        'AssignedBy': body.get('assigned_by', 'Admin')
    }
    
    table.put_item(Item=item)
    print(f"--> Allocated IP: {ip_address}")
    return build_response(200, {"message": "IP allocated", "data": item})

def get_ips(tenant_id, network_cidr):
    response = table.query(
        KeyConditionExpression=Key('PK').eq(tenant_id) & Key('SK').begins_with(f"IP#{network_cidr}#")
    )
    return build_response(200, {"count": len(response.get('Items', [])), "ips": response.get('Items', [])})

def put_trunk(tenant_id, body):
    trunk_id = body.get('trunk_id')
    if not trunk_id:
        return build_response(400, {"message": "trunk_id is required"})

    item = {
        'PK': tenant_id,
        'SK': f"TRUNK#{trunk_id}",
        'Name': body.get('name', 'New Trunk'),
        'VLANs': body.get('vlans', 'All'),
        'Port': body.get('port', 'Unknown'),
        'Status': body.get('status', 'Active')
    }
    
    table.put_item(Item=item)
    print(f"--> Saved Trunk: {item['SK']}")
    return build_response(201, {"message": "Trunk saved successfully", "data": item})

def delete_trunk(tenant_id, trunk_id):
    if not trunk_id:
        return build_response(400, {"message": "trunk_id is required to delete"})

    table.delete_item(
        Key={
            'PK': tenant_id,
            'SK': f"TRUNK#{trunk_id}"
        }
    )
    print(f"--> Deleted Trunk: TRUNK#{trunk_id}")
    return build_response(200, {"message": "Trunk deleted successfully"})

def get_trunks(tenant_id):
    response = table.query(
        KeyConditionExpression=Key('PK').eq(tenant_id) & Key('SK').begins_with('TRUNK#')
    )
    print(f"--> Retrieved {len(response.get('Items', []))} Trunks")
    return build_response(200, {"count": len(response.get('Items', [])), "trunks": response.get('Items', [])})

def get_dhcp_options(tenant_id):
    response = table.query(
        KeyConditionExpression=Key('PK').eq(tenant_id) & Key('SK').begins_with('DHCPOPT#')
    )
    print(f"--> Retrieved {len(response.get('Items', []))} DHCP Options")
    return build_response(200, {"count": len(response.get('Items', [])), "dhcp_options": response.get('Items', [])})

def put_scope(tenant_id, body):
    scope_id = body.get('scope_id')
    if not scope_id:
        return build_response(400, {"message": "scope_id is required"})

    item = {
        'PK': tenant_id,
        'SK': f"SCOPE#{scope_id}",
        'NetworkCIDR': body.get('network_cidr', ''),
        'RangeStart': body.get('range_start', ''),
        'RangeEnd': body.get('range_end', ''),
        'Gateway': body.get('gateway', ''),
        'Status': body.get('status', 'Active')
    }
    
    table.put_item(Item=item)
    print(f"--> Saved DHCP Scope: {item['SK']}")
    return build_response(201, {"message": "Scope saved successfully", "data": item})

def delete_scope(tenant_id, scope_id):
    if not scope_id:
        return build_response(400, {"message": "scope_id is required to delete"})

    table.delete_item(
        Key={
            'PK': tenant_id,
            'SK': f"SCOPE#{scope_id}"
        }
    )
    print(f"--> Deleted DHCP Scope: SCOPE#{scope_id}")
    return build_response(200, {"message": "Scope deleted successfully"})

def get_scopes(tenant_id):
    response = table.query(
        KeyConditionExpression=Key('PK').eq(tenant_id) & Key('SK').begins_with('SCOPE#')
    )
    print(f"--> Retrieved {len(response.get('Items', []))} Scopes")
    return build_response(200, {"count": len(response.get('Items', [])), "scopes": response.get('Items', [])})

def build_response(status_code, body):
    return {
        "statusCode": status_code,
        "headers": {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "OPTIONS,POST,GET,PUT,DELETE",
            "Access-Control-Allow-Headers": "Content-Type"
        },
        "body": json.dumps(body, cls=DecimalEncoder)
    }