import React, { useState, useEffect } from 'react';
import { Network, Server, Activity, X, Trash2, Edit, ChevronRight, Monitor, GitCommit, Layers } from 'lucide-react';

function App() {
  const [currentView, setCurrentView] = useState('subnets');
  const [selectedSubnet, setSelectedSubnet] = useState(null);

  const [subnets, setSubnets] = useState([]);
  const [ips, setIps] = useState([]);
  const [trunks, setTrunks] = useState([]);
  const [scopes, setScopes] = useState([]);

  const [isSubnetModalOpen, setIsSubnetModalOpen] = useState(false);
  const [isEditingSubnet, setIsEditingSubnet] = useState(false);
  const [isIpModalOpen, setIsIpModalOpen] = useState(false);
  const [isTrunkModalOpen, setIsTrunkModalOpen] = useState(false);
  const [isEditingTrunk, setIsEditingTrunk] = useState(false);
  const [isScopeModalOpen, setIsScopeModalOpen] = useState(false);
  const [isEditingScope, setIsEditingScope] = useState(false);
  
  const [subnetForm, setSubnetForm] = useState({ network_cidr: '', vlan_id: '', description: '' });
  const [ipForm, setIpForm] = useState({ ip_address: '', device_name: '', mac_address: '' });
  const [trunkForm, setTrunkForm] = useState({ trunk_id: '', name: '', vlans: '', port: '', status: 'Active' });
  const [scopeForm, setScopeForm] = useState({ scope_id: '', network_cidr: '', range_start: '', range_end: '', gateway: '', status: 'Active' });

  // --- API CALLS ---
  const fetchSubnets = () => fetch('http://127.0.0.1:5000/subnets').then(res => res.json()).then(data => setSubnets(data.subnets || []));
  const fetchIps = (cidr) => fetch(`http://127.0.0.1:5000/ips?subnet=${encodeURIComponent(cidr)}`).then(res => res.json()).then(data => setIps(data.ips || []));
  const fetchTrunks = () => fetch('http://127.0.0.1:5000/trunks').then(res => res.json()).then(data => setTrunks(data.trunks || []));
  const fetchScopes = () => fetch('http://127.0.0.1:5000/scopes').then(res => res.json()).then(data => setScopes(data.scopes || []));

  useEffect(() => { fetchSubnets(); }, []);

  // Submit Handlers
  const handleSubnetSubmit = (e) => { e.preventDefault(); fetch('http://127.0.0.1:5000/subnets', { method: isEditingSubnet ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(subnetForm) }).then(() => { setIsSubnetModalOpen(false); fetchSubnets(); }); };
  const handleIpSubmit = (e) => { e.preventDefault(); fetch('http://127.0.0.1:5000/ips', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ network_cidr: selectedSubnet, ...ipForm }) }).then(() => { setIsIpModalOpen(false); setIpForm({ ip_address: '', device_name: '', mac_address: '' }); fetchIps(selectedSubnet); }); };
  const handleTrunkSubmit = (e) => { e.preventDefault(); fetch('http://127.0.0.1:5000/trunks', { method: isEditingTrunk ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(trunkForm) }).then(() => { setIsTrunkModalOpen(false); setTrunkForm({ trunk_id: '', name: '', vlans: '', port: '', status: 'Active' }); fetchTrunks(); }); };
  const handleScopeSubmit = (e) => { e.preventDefault(); fetch('http://127.0.0.1:5000/scopes', { method: isEditingScope ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(scopeForm) }).then(() => { setIsScopeModalOpen(false); setScopeForm({ scope_id: '', network_cidr: '', range_start: '', range_end: '', gateway: '', status: 'Active' }); fetchScopes(); }); };

  // Delete Handlers
  const deleteSubnet = (cidr) => { if (window.confirm(`Deallocate subnet ${cidr}?`)) fetch('http://127.0.0.1:5000/subnets', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ network_cidr: cidr }) }).then(() => fetchSubnets()); };
  const deleteIp = (cidr, ip) => { if (window.confirm(`Deallocate ${ip}?`)) fetch('http://127.0.0.1:5000/ips', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ network_cidr: cidr, ip_address: ip }) }).then(() => fetchIps(cidr)); };
  const deleteTrunk = (id) => { if (window.confirm(`Remove Trunk ${id}?`)) fetch('http://127.0.0.1:5000/trunks', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trunk_id: id }) }).then(() => fetchTrunks()); };
  const deleteScope = (id) => { if (window.confirm(`Remove Scope ${id}?`)) fetch('http://127.0.0.1:5000/scopes', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scope_id: id }) }).then(() => fetchScopes()); };

  // View Navigation
  const navigateToIps = (cidr) => { setSelectedSubnet(cidr); setCurrentView('ips'); fetchIps(cidr); };
  const loadTrunksView = () => { setCurrentView('trunks'); fetchTrunks(); };
  const loadScopesView = () => { setCurrentView('scopes'); fetchScopes(); };

  // Edit Helpers
  const openEditSubnet = (item) => { setSubnetForm({ network_cidr: item.SK.replace('SUBNET#', ''), vlan_id: item.VLAN_ID, description: item.Description }); setIsEditingSubnet(true); setIsSubnetModalOpen(true); };
  const openEditTrunk = (item) => { setTrunkForm({ trunk_id: item.SK.replace('TRUNK#', ''), name: item.Name, vlans: item.VLANs, port: item.Port, status: item.Status }); setIsEditingTrunk(true); setIsTrunkModalOpen(true); };
  const openEditScope = (item) => { setScopeForm({ scope_id: item.SK.replace('SCOPE#', ''), network_cidr: item.NetworkCIDR, range_start: item.RangeStart, range_end: item.RangeEnd, gateway: item.Gateway, status: item.Status }); setIsEditingScope(true); setIsScopeModalOpen(true); };

  return (
    <div style={{ display: 'flex', height: '100%', width: '100%', position: 'relative' }}>
      
      {/* SIDEBAR */}
      <nav style={{ width: '250px', backgroundColor: '#1e293b', color: 'white', padding: '20px' }}>
        <h2 style={{ marginBottom: '30px', fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Network size={24} /> MFG Corp IPAM
        </h2>
        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '15px', padding: 0 }}>
          <li onClick={() => setCurrentView('subnets')} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', color: currentView === 'subnets' || currentView === 'ips' ? '#38bdf8' : 'white' }}><Server size={18} /> Subnets</li>
          <li onClick={loadScopesView} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', color: currentView === 'scopes' ? '#38bdf8' : 'white' }}><Layers size={18} /> DHCP Scopes</li>
          <li onClick={loadTrunksView} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', color: currentView === 'trunks' ? '#38bdf8' : 'white' }}><GitCommit size={18} /> Network Trunks</li>
        </ul>
      </nav>

      {/* MAIN CONTENT AREA */}
      <main style={{ flex: 1, padding: '40px', overflowY: 'auto', backgroundColor: '#f8fafc' }}>
        
        {/* VIEW: SUBNETS */}
        {currentView === 'subnets' && (
          <>
            <header style={{ marginBottom: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h1 style={{ margin: 0, color: '#0f172a' }}>Network Subnets</h1>
              <button onClick={() => { setSubnetForm({network_cidr:'', vlan_id:'', description:''}); setIsEditingSubnet(false); setIsSubnetModalOpen(true); }} style={{ padding: '10px 20px', backgroundColor: '#0ea5e9', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>+ Allocate Subnet</button>
            </header>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
              {subnets.map((subnet, index) => {
                const rawCidr = subnet.SK.replace('SUBNET#', '');
                return (
                  <div key={index} style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', position: 'relative' }}>
                    <div style={{ position: 'absolute', top: '15px', right: '15px', display: 'flex', gap: '10px' }}><Edit size={16} color="#64748b" style={{ cursor: 'pointer' }} onClick={() => openEditSubnet(subnet)} /><Trash2 size={16} color="#ef4444" style={{ cursor: 'pointer' }} onClick={() => deleteSubnet(rawCidr)} /></div>
                    <h3 style={{ margin: '0 0 10px 0', fontSize: '1.1rem', color: '#0f172a' }}>{rawCidr}</h3>
                    <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '15px' }}>{subnet.Description}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ padding: '4px 8px', backgroundColor: '#e2e8f0', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 'bold', color: '#334155' }}>VLAN: {subnet.VLAN_ID}</div>
                      <button onClick={() => navigateToIps(rawCidr)} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 12px', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold', color: '#334155' }}>View IPs <ChevronRight size={14} /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* VIEW: IP ADDRESSES */}
        {currentView === 'ips' && (
          <>
            <header style={{ marginBottom: '30px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#64748b', marginBottom: '10px', cursor: 'pointer' }} onClick={() => setCurrentView('subnets')}><Server size={16} /> <span>Subnets</span> <ChevronRight size={16} /> <strong>{selectedSubnet}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h1 style={{ margin: 0, color: '#0f172a' }}>Allocated IP Addresses</h1>
                <button onClick={() => setIsIpModalOpen(true)} style={{ padding: '10px 20px', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>+ Assign IP</button>
              </div>
            </header>
            {ips.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', backgroundColor: 'white', borderRadius: '8px', color: '#94a3b8' }}>No IP addresses have been allocated.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {ips.map((ip, index) => {
                  const rawIp = ip.SK.split('#')[2]; 
                  return (
                    <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'white', padding: '15px 20px', borderRadius: '8px', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                        <strong style={{ fontSize: '1.1rem', color: '#0f172a', width: '130px' }}>{rawIp}</strong>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#475569', fontSize: '0.9rem' }}><Monitor size={16}/> {ip.Device}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <div style={{ color: '#94a3b8', fontSize: '0.85rem', fontFamily: 'monospace' }}>{ip.MAC}</div>
                        <div style={{ padding: '4px 10px', backgroundColor: '#dcfce7', color: '#166534', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 'bold' }}>{ip.Status}</div>
                        <div style={{ borderLeft: '1px solid #e2e8f0', height: '24px', margin: '0 5px' }}></div>
                        <Trash2 size={18} color="#ef4444" style={{ cursor: 'pointer' }} onClick={() => deleteIp(selectedSubnet, rawIp)} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* VIEW: TRUNKS */}
        {currentView === 'trunks' && (
          <>
            <header style={{ marginBottom: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h1 style={{ margin: 0, color: '#0f172a' }}>Network Trunks</h1>
              <button onClick={() => { setTrunkForm({trunk_id:'', name:'', vlans:'', port:'', status:'Active'}); setIsEditingTrunk(false); setIsTrunkModalOpen(true); }} style={{ padding: '10px 20px', backgroundColor: '#8b5cf6', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>+ Define Trunk</button>
            </header>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '20px' }}>
              {trunks.map((trunk, index) => {
                const rawTrunkId = trunk.SK.replace('TRUNK#', '');
                return (
                  <div key={index} style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', position: 'relative', borderLeft: trunk.Status === 'Active' ? '4px solid #10b981' : '4px solid #94a3b8' }}>
                    <div style={{ position: 'absolute', top: '15px', right: '15px', display: 'flex', gap: '10px' }}><Edit size={16} color="#64748b" style={{ cursor: 'pointer' }} onClick={() => openEditTrunk(trunk)} /><Trash2 size={16} color="#ef4444" style={{ cursor: 'pointer' }} onClick={() => deleteTrunk(rawTrunkId)} /></div>
                    <h3 style={{ margin: '0 0 5px 0', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px', color: '#0f172a' }}><GitCommit size={18} color="#8b5cf6"/> {trunk.Name}</h3>
                    <p style={{ color: '#94a3b8', fontSize: '0.85rem', fontFamily: 'monospace', marginBottom: '15px' }}>ID: {rawTrunkId}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f1f5f9', padding: '10px', borderRadius: '6px' }}>
                      <div><div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 'bold' }}>Port</div><div style={{ fontWeight: '600', color: '#334155' }}>{trunk.Port}</div></div>
                      <div style={{ textAlign: 'right' }}><div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 'bold' }}>Allowed VLANs</div><div style={{ fontWeight: '600', color: '#0369a1' }}>{trunk.VLANs}</div></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* VIEW: DHCP SCOPES */}
        {currentView === 'scopes' && (
          <>
            <header style={{ marginBottom: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h1 style={{ margin: 0, color: '#0f172a' }}>DHCP Scopes</h1>
              <button onClick={() => { setScopeForm({scope_id:'', network_cidr:'', range_start:'', range_end:'', gateway:'', status:'Active'}); setIsEditingScope(false); setIsScopeModalOpen(true); }} style={{ padding: '10px 20px', backgroundColor: '#f59e0b', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>+ Define Scope</button>
            </header>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '20px' }}>
              {scopes.map((scope, index) => {
                const rawScopeId = scope.SK.replace('SCOPE#', '');
                return (
                  <div key={index} style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', position: 'relative', borderLeft: scope.Status === 'Active' ? '4px solid #10b981' : '4px solid #94a3b8' }}>
                    <div style={{ position: 'absolute', top: '15px', right: '15px', display: 'flex', gap: '10px' }}><Edit size={16} color="#64748b" style={{ cursor: 'pointer' }} onClick={() => openEditScope(scope)} /><Trash2 size={16} color="#ef4444" style={{ cursor: 'pointer' }} onClick={() => deleteScope(rawScopeId)} /></div>
                    <h3 style={{ margin: '0 0 5px 0', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px', color: '#0f172a' }}><Layers size={18} color="#f59e0b"/> {rawScopeId}</h3>
                    <p style={{ color: '#0369a1', fontSize: '0.9rem', fontWeight: 'bold', marginBottom: '15px' }}>Target: {scope.NetworkCIDR}</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', backgroundColor: '#f1f5f9', padding: '15px', borderRadius: '6px', fontSize: '0.85rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Pool Start:</span> <strong style={{ color: '#334155' }}>{scope.RangeStart}</strong></div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Pool End:</span> <strong style={{ color: '#334155' }}>{scope.RangeEnd}</strong></div>
                      <div style={{ borderTop: '1px solid #cbd5e1', margin: '5px 0' }}></div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Excluded Gateway:</span> <strong style={{ color: '#ef4444' }}>{scope.Gateway}</strong></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

      </main>

      {/* --- NEW FOOTER --- */}
        <footer style={{ marginTop: 'auto', paddingTop: '40px', paddingBottom: '10px', textAlign: 'center', color: '#94a3b8', fontSize: '0.8rem' }}>
          &copy; {new Date().getFullYear()} MFGCORP.NET. Released under the MIT License.
        </footer>

      {/* --- ALL MODALS --- */}
      
      {/* MODAL: SUBNET FORM */}
      {isSubnetModalOpen && (
        <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '8px', width: '400px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, color: '#0f172a' }}>{isEditingSubnet ? 'Edit Subnet' : 'Allocate Subnet'}</h2>
              <X size={20} style={{ cursor: 'pointer', color: '#64748b' }} onClick={() => setIsSubnetModalOpen(false)} />
            </div>
            <form onSubmit={handleSubnetSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <input required name="network_cidr" placeholder="CIDR (e.g. 10.0.0.0/24)" value={subnetForm.network_cidr} onChange={(e) => setSubnetForm({...subnetForm, network_cidr: e.target.value})} disabled={isEditingSubnet} style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', backgroundColor: isEditingSubnet ? '#f1f5f9' : 'white', color: '#0f172a' }} />
              <input required type="number" name="vlan_id" placeholder="VLAN ID" value={subnetForm.vlan_id} onChange={(e) => setSubnetForm({...subnetForm, vlan_id: e.target.value})} style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', color: '#0f172a' }} />
              <input required name="description" placeholder="Description" value={subnetForm.description} onChange={(e) => setSubnetForm({...subnetForm, description: e.target.value})} style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', color: '#0f172a' }} />
              <button type="submit" style={{ padding: '10px', backgroundColor: '#0ea5e9', color: 'white', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' }}>Save Subnet</button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: IP ADDRESS FORM */}
      {isIpModalOpen && (
        <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '8px', width: '400px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, color: '#0f172a' }}>Assign IP Address</h2>
              <X size={20} style={{ cursor: 'pointer', color: '#64748b' }} onClick={() => setIsIpModalOpen(false)} />
            </div>
            <form onSubmit={handleIpSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Target Subnet: <strong style={{ color: '#0f172a' }}>{selectedSubnet}</strong></div>
              <input required name="ip_address" placeholder="IP Address (e.g. 10.0.0.5)" value={ipForm.ip_address} onChange={(e) => setIpForm({...ipForm, ip_address: e.target.value})} style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', color: '#0f172a' }} />
              <input required name="device_name" placeholder="Device Hostname" value={ipForm.device_name} onChange={(e) => setIpForm({...ipForm, device_name: e.target.value})} style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', color: '#0f172a' }} />
              <input name="mac_address" placeholder="MAC Address (Optional)" value={ipForm.mac_address} onChange={(e) => setIpForm({...ipForm, mac_address: e.target.value})} style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', color: '#0f172a' }} />
              <button type="submit" style={{ padding: '10px', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' }}>Allocate IP</button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TRUNK FORM */}
      {isTrunkModalOpen && (
        <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '8px', width: '400px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, color: '#0f172a' }}>{isEditingTrunk ? 'Edit Trunk' : 'Define Trunk'}</h2>
              <X size={20} style={{ cursor: 'pointer', color: '#64748b' }} onClick={() => setIsTrunkModalOpen(false)} />
            </div>
            <form onSubmit={handleTrunkSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <input required name="trunk_id" placeholder="Trunk ID (e.g. TRK-01)" value={trunkForm.trunk_id} onChange={(e) => setTrunkForm({...trunkForm, trunk_id: e.target.value})} disabled={isEditingTrunk} style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', backgroundColor: isEditingTrunk ? '#f1f5f9' : 'white', color: '#0f172a' }} />
              <input required name="name" placeholder="Name (e.g. Core to Dist-A)" value={trunkForm.name} onChange={(e) => setTrunkForm({...trunkForm, name: e.target.value})} style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', color: '#0f172a' }} />
              <input required name="port" placeholder="Port Interface (e.g. eth1/1)" value={trunkForm.port} onChange={(e) => setTrunkForm({...trunkForm, port: e.target.value})} style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', color: '#0f172a' }} />
              <input required name="vlans" placeholder="Allowed VLANs (e.g. 10,20,50-100)" value={trunkForm.vlans} onChange={(e) => setTrunkForm({...trunkForm, vlans: e.target.value})} style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', color: '#0f172a' }} />
              <select name="status" value={trunkForm.status} onChange={(e) => setTrunkForm({...trunkForm, status: e.target.value})} style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', color: '#0f172a' }}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
              <button type="submit" style={{ padding: '10px', backgroundColor: '#8b5cf6', color: 'white', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' }}>Save Trunk</button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DHCP SCOPE FORM */}
      {isScopeModalOpen && (
        <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '8px', width: '400px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, color: '#0f172a' }}>{isEditingScope ? 'Edit Scope' : 'Define Scope'}</h2>
              <X size={20} style={{ cursor: 'pointer', color: '#64748b' }} onClick={() => setIsScopeModalOpen(false)} />
            </div>
            <form onSubmit={handleScopeSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <input required name="scope_id" placeholder="Scope ID (e.g. SCOPE-VLAN50)" value={scopeForm.scope_id} onChange={(e) => setScopeForm({...scopeForm, scope_id: e.target.value})} disabled={isEditingScope} style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', backgroundColor: isEditingScope ? '#f1f5f9' : 'white', color: '#0f172a' }} />
              <input required name="network_cidr" placeholder="Target CIDR (e.g. 10.0.50.0/24)" value={scopeForm.network_cidr} onChange={(e) => setScopeForm({...scopeForm, network_cidr: e.target.value})} style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', color: '#0f172a' }} />
              <div style={{ display: 'flex', gap: '10px' }}>
                <input required name="range_start" placeholder="Start IP (.2)" value={scopeForm.range_start} onChange={(e) => setScopeForm({...scopeForm, range_start: e.target.value})} style={{ flex: 1, padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', color: '#0f172a' }} />
                <input required name="range_end" placeholder="End IP (.254)" value={scopeForm.range_end} onChange={(e) => setScopeForm({...scopeForm, range_end: e.target.value})} style={{ flex: 1, padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', color: '#0f172a' }} />
              </div>
              <input required name="gateway" placeholder="Reserved Gateway IP (.1)" value={scopeForm.gateway} onChange={(e) => setScopeForm({...scopeForm, gateway: e.target.value})} style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', color: '#0f172a' }} />
              <select name="status" value={scopeForm.status} onChange={(e) => setScopeForm({...scopeForm, status: e.target.value})} style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '4px', color: '#0f172a' }}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
              <button type="submit" style={{ padding: '10px', backgroundColor: '#f59e0b', color: 'white', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' }}>Save Scope</button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;