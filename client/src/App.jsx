import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import axios from 'axios'

function useAuth() {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('user')
    return raw ? JSON.parse(raw) : null
  })
  const login = async (email, password, createIfMissing) => {
    const res = await axios.post('http://localhost:3001/api/login', { email, password, createIfMissing })
    setUser(res.data.user)
    localStorage.setItem('user', JSON.stringify(res.data.user))
    return res.data.user
  }
  const logout = () => {
    setUser(null)
    localStorage.removeItem('user')
  }
  return { user, login, logout }
}

function Layout({ children, onLogout }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link to="/" className="text-xl font-semibold text-blue-700">HRstackk</Link>
            <Link to="/onboarding" className="text-gray-700 hover:text-blue-700">Onboarding</Link>
            <Link to="/deals" className="text-gray-700 hover:text-blue-700">Deals</Link>
            <Link to="/resources" className="text-gray-700 hover:text-blue-700">Resources</Link>
            <AdminLink />
          </div>
          <button onClick={onLogout} className="px-3 py-1.5 bg-gray-100 rounded hover:bg-gray-200">Logout</button>
        </div>
      </nav>
      <main className="max-w-6xl mx-auto px-4 py-6">{children}</main>
    </div>
  )
}

function AdminLink() {
  const u = JSON.parse(localStorage.getItem('user') || 'null')
  if (!u || u.role !== 'ADMIN') return null
  return <Link to="/admin" className="text-gray-700 hover:text-blue-700">Admin</Link>
}

function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [createIfMissing, setCreateIfMissing] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await onLogin(email, password, createIfMissing)
      navigate('/onboarding')
    } catch {
      setError('Login failed')
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={submit} className="bg-white p-6 rounded-lg shadow w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-semibold">Sign in</h1>
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <input value={email} onChange={(e)=>setEmail(e.target.value)} type="email" placeholder="Email" className="w-full border rounded px-3 py-2" />
        <input value={password} onChange={(e)=>setPassword(e.target.value)} type="password" placeholder="Password" className="w-full border rounded px-3 py-2" />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={createIfMissing} onChange={()=>setCreateIfMissing(!createIfMissing)} />
          Create user if missing
        </label>
        <button disabled={loading} className="w-full bg-blue-700 text-white py-2 rounded">{loading ? 'Signing in...' : 'Sign in'}</button>
      </form>
    </div>
  )
}

function AdminLayout({ children }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/admin/overview" className="px-3 py-1.5 rounded bg-gray-100 hover:bg-gray-200">Overview</Link>
        <Link to="/admin/deals" className="px-3 py-1.5 rounded bg-gray-100 hover:bg-gray-200">Reps & Deals</Link>
        <Link to="/admin/resources" className="px-3 py-1.5 rounded bg-gray-100 hover:bg-gray-200">Resources</Link>
      </div>
      {children}
    </div>
  )
}

function AdminOverview() {
  const [rows, setRows] = useState([])
  const [filter, setFilter] = useState('all')
  useEffect(()=>{
    axios.get('http://localhost:3001/api/admin/onboarding-overview').then(r=>setRows(r.data))
  },[])
  const filtered = rows.filter(r=>{
    if (filter === 'incomplete') return r.percent < 100
    if (filter === 'complete') return r.percent === 100
    return true
  })
  return (
    <div className="space-y-3">
      <div className="text-lg font-semibold">Onboarding Overview</div>
      <div className="flex gap-2">
        <select value={filter} onChange={e=>setFilter(e.target.value)} className="border rounded px-2 py-1">
          <option value="all">All</option>
          <option value="incomplete">Incomplete</option>
          <option value="complete">Complete</option>
        </select>
        <a className="px-3 py-1.5 rounded bg-blue-700 text-white" href="http://localhost:3001/api/admin/export/deals">Export Deals CSV</a>
      </div>
      <table className="w-full border rounded bg-white">
        <thead>
          <tr className="text-left border-b">
            <th className="p-2">Name</th>
            <th className="p-2">Email</th>
            <th className="p-2">% Complete</th>
            <th className="p-2">Missing</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map(r=>(
            <tr key={r.userId} className="border-t">
              <td className="p-2">{r.name}</td>
              <td className="p-2">{r.email}</td>
              <td className="p-2">{r.percent}%</td>
              <td className="p-2">{r.missing}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function AdminDeals() {
  const [rows, setRows] = useState([])
  const [deals, setDeals] = useState([])
  useEffect(()=>{
    axios.get('http://localhost:3001/api/admin/deals-overview').then(r=>setRows(r.data))
    axios.get('http://localhost:3001/api/admin/agents').then(async r=>{
      const list = []
      for (const a of r.data) {
        const d = await axios.get(`http://localhost:3001/api/deals/${a.id}`)
        list.push(...d.data)
      }
      setDeals(list)
    })
  },[])
  const updateStatus = async (id, status) => {
    await axios.patch(`http://localhost:3001/api/deals/${id}/status`, { status })
    // refresh overview
    const r = await axios.get('http://localhost:3001/api/admin/deals-overview')
    setRows(r.data)
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <div className="text-lg font-semibold mb-2">Reps & Deals Overview</div>
        <table className="w-full border rounded bg-white">
          <thead>
            <tr className="text-left border-b">
              <th className="p-2">Rep</th>
              <th className="p-2">Deals</th>
              <th className="p-2">Total Commission</th>
              <th className="p-2">Paid/Pending/Approved</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.agentId} className="border-t">
                <td className="p-2">{r.agentName}</td>
                <td className="p-2">{r.count}</td>
                <td className="p-2">${r.totalCommission.toFixed(2)}</td>
                <td className="p-2">{r.paid}/{r.pending}/{r.approved}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <div className="text-lg font-semibold mb-2">All Deals</div>
        <ul className="space-y-2">
          {deals.map(d=>(
            <li key={d.id} className="border rounded p-3 bg-white">
              <div className="font-medium">{d.propertyAddress}</div>
              <div className="text-sm text-gray-700">${d.salePrice.toFixed(2)} • {d.commissionRate}% • ${d.commissionAmount.toFixed(2)}</div>
              <div className="flex gap-2 mt-2">
                <span className="text-xs px-2 py-1 rounded bg-gray-100">Status: {d.status}</span>
                <button onClick={()=>updateStatus(d.id,'APPROVED')} className="text-xs px-2 py-1 rounded bg-yellow-200">Approve</button>
                <button onClick={()=>updateStatus(d.id,'PAID')} className="text-xs px-2 py-1 rounded bg-green-200">Mark Paid</button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function AdminResources() {
  const [list, setList] = useState([])
  const [form, setForm] = useState({ title:'', category:'TRAINING', content:'', fileUrl:'' })
  const load = () => axios.get('http://localhost:3001/api/resources').then(r=>setList(r.data))
  useEffect(()=>{ load() },[])
  const add = async (e) => {
    e.preventDefault()
    await axios.post('http://localhost:3001/api/resources', form)
    setForm({ title:'', category:'TRAINING', content:'', fileUrl:'' })
    load()
  }
  const remove = async (id) => {
    await axios.delete(`http://localhost:3001/api/resources/${id}`)
    load()
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <form onSubmit={add} className="bg-white p-4 rounded border space-y-2">
        <div className="text-lg font-semibold">Add Resource</div>
        <input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Title" className="w-full border rounded px-3 py-2" />
        <select value={form.category} onChange={e=>setForm({...form,category:e.target.value})} className="w-full border rounded px-3 py-2">
          <option>TRAINING</option>
          <option>REGULATION</option>
          <option>SCRIPT</option>
        </select>
        <input value={form.fileUrl} onChange={e=>setForm({...form,fileUrl:e.target.value})} placeholder="File URL (optional)" className="w-full border rounded px-3 py-2" />
        <textarea value={form.content} onChange={e=>setForm({...form,content:e.target.value})} placeholder="Content/Description" className="w-full border rounded px-3 py-2" />
        <button className="bg-blue-700 text-white px-3 py-2 rounded">Save</button>
      </form>
      <div>
        <div className="text-lg font-semibold mb-2">Resources</div>
        <ul className="space-y-2">
          {list.map(r=>(
            <li key={r.id} className="border rounded p-3 bg-white">
              <div className="font-medium">{r.title} <span className="text-xs text-gray-600">({r.category})</span></div>
              {r.fileUrl && <a className="text-blue-700 text-sm" href={r.fileUrl} target="_blank">Open</a>}
              {r.content && <div className="text-sm">{r.content}</div>}
              <button onClick={()=>remove(r.id)} className="text-xs px-2 py-1 rounded bg-red-200 mt-2">Delete</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function Onboarding() {
  const [tasks, setTasks] = useState([])
  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const [active, setActive] = useState(null)
  const [formData, setFormData] = useState({})
  const load = async () => {
    const res = await axios.get(`http://localhost:3001/api/onboarding/${user.id}`)
    setTasks(res.data)
  }
  useEffect(()=>{ if (user) load() },[])
  const toggle = async (taskId, checked) => {
    await axios.post(`http://localhost:3001/api/onboarding/${user.id}/complete`, { taskId, completed: checked })
    load()
  }
  const pct = tasks.length ? Math.round((tasks.filter(t=>t.completed).length / tasks.length) * 100) : 0
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="w-full bg-gray-200 h-3 rounded">
          <div className="h-3 bg-blue-700 rounded" style={{ width: `${pct}%` }} />
        </div>
        <div className="text-sm">{pct}%</div>
      </div>
      <ul className="space-y-3">
        {tasks.map(t=>(
          <li key={t.id} className="flex flex-col gap-3 border rounded p-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">{t.title}</div>
                {t.description && <div className="text-sm text-gray-600">{t.description}</div>}
              </div>
              {t.type === 'FORM' ? (
                t.completed ? <span className="text-xs px-2 py-1 rounded bg-green-100">Completed</span> :
                <button className="px-3 py-1.5 rounded bg-blue-700 text-white" onClick={()=>{ setActive(t); setFormData({}) }}>Fill form</button>
              ) : (
                <input type="checkbox" checked={!!t.completed} onChange={(e)=>toggle(t.id, e.target.checked)} />
              )}
            </div>
            {active && active.id === t.id && t.type === 'FORM' && (
              <div className="bg-gray-50 rounded p-3 space-y-2">
                {(Array.isArray(active.requiredFields ? JSON.parse(active.requiredFields) : []) ? JSON.parse(active.requiredFields) : []).map(f=>(
                  <div key={f.name} className="space-y-1">
                    <div className="text-sm">{f.label}{f.required ? ' *' : ''}</div>
                    {f.type === 'checkbox' ? (
                      <input type="checkbox" checked={!!formData[f.name]} onChange={e=>setFormData({...formData,[f.name]:e.target.checked})} />
                    ) : (
                      <input type={f.type} value={formData[f.name]||''} onChange={e=>setFormData({...formData,[f.name]:e.target.value})} className="w-full border rounded px-3 py-2" />
                    )}
                  </div>
                ))}
                <div className="flex gap-2">
                  <button className="px-3 py-1.5 rounded bg-gray-200" onClick={()=>setActive(null)}>Cancel</button>
                  <button className="px-3 py-1.5 rounded bg-blue-700 text-white" onClick={async ()=>{
                    await axios.post(`http://localhost:3001/api/onboarding/${user.id}/tasks/${t.id}/submit`, formData)
                    setActive(null)
                    load()
                  }}>Submit</button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Deals() {
  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const [form, setForm] = useState({ propertyAddress:'', salePrice:'', commissionRate:'', dealDate:'' })
  const [deals, setDeals] = useState([])
  const load = async () => {
    const res = await axios.get(`http://localhost:3001/api/deals/${user.id}`)
    setDeals(res.data)
  }
  useEffect(()=>{ if (user) load() },[])
  const submit = async (e) => {
    e.preventDefault()
    const payload = { ...form, agentId: user.id }
    await axios.post('http://localhost:3001/api/deals', payload)
    setForm({ propertyAddress:'', salePrice:'', commissionRate:'', dealDate:'' })
    load()
  }
  const commission = form.salePrice && form.commissionRate ? (parseFloat(form.salePrice) * (parseFloat(form.commissionRate)/100)) : 0
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <form onSubmit={submit} className="bg-white p-4 rounded border space-y-3">
        <div className="text-lg font-semibold">Deal tracker</div>
        <input value={form.propertyAddress} onChange={e=>setForm({...form, propertyAddress:e.target.value})} placeholder="Property address" className="w-full border rounded px-3 py-2" />
        <input value={form.salePrice} onChange={e=>setForm({...form, salePrice:e.target.value})} placeholder="Sale price" className="w-full border rounded px-3 py-2" />
        <input value={form.commissionRate} onChange={e=>setForm({...form, commissionRate:e.target.value})} placeholder="Commission % (e.g., 3)" className="w-full border rounded px-3 py-2" />
        <input value={form.dealDate} onChange={e=>setForm({...form, dealDate:e.target.value})} type="date" className="w-full border rounded px-3 py-2" />
        <div className="text-sm">Commission: ${commission.toFixed(2)}</div>
        <button className="bg-blue-700 text-white px-3 py-2 rounded">Save</button>
      </form>
      <div className="space-y-3">
        <div className="text-lg font-semibold">Recent deals</div>
        <ul className="space-y-2">
          {deals.map(d=>(
            <li key={d.id} className="border rounded p-3">
              <div className="font-medium">{d.propertyAddress}</div>
              <div className="text-sm text-gray-700">${d.salePrice.toFixed(2)} • {d.commissionRate}% • ${d.commissionAmount.toFixed(2)}</div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function Resources() {
  const [resources, setResources] = useState([])
  useEffect(()=>{
    axios.get('http://localhost:3001/api/resources').then(r=>setResources(r.data))
  },[])
  return (
    <div className="space-y-4">
      <div className="text-lg font-semibold">Resource hub</div>
      <ul className="space-y-2">
        {resources.map(r=>(
          <li key={r.id} className="border rounded p-3">
            <div className="font-medium">{r.title}</div>
            <div className="text-sm text-gray-700">{r.category}</div>
            {r.fileUrl && <a className="text-blue-700 text-sm" href={r.fileUrl} target="_blank">Open</a>}
            {r.content && <div className="text-sm">{r.content}</div>}
          </li>
        ))}
      </ul>
    </div>
  )
}

function AppRoot() {
  const { user, login, logout } = useAuth()
  if (!user) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="*" element={<Login onLogin={login} />} />
        </Routes>
      </BrowserRouter>
    )
  }
  return (
    <BrowserRouter>
      <Layout onLogout={logout}>
        <Routes>
          <Route path="/" element={<Navigate to="/onboarding" />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/deals" element={<Deals />} />
          <Route path="/resources" element={<Resources />} />
          <Route path="/admin" element={<AdminLayout><Navigate to="/admin/overview" /></AdminLayout>} />
          <Route path="/admin/overview" element={<AdminLayout><AdminOverview /></AdminLayout>} />
          <Route path="/admin/deals" element={<AdminLayout><AdminDeals /></AdminLayout>} />
          <Route path="/admin/resources" element={<AdminLayout><AdminResources /></AdminLayout>} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default AppRoot
