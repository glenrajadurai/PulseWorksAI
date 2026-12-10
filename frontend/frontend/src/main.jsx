import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter,Navigate,Route,Routes } from 'react-router'
import './index.css'
import Workspace from './Workspace.jsx'
import Login from './Login.jsx'
import Tasks from './components/Tasks.jsx'
import ProtectedRoute from './ProtectedRoute.jsx'
import Signup from './Signup.jsx'
import AddWorkspace from './AddWorkspace.jsx'
import WorkspaceChat from './WorkspaceChat.jsx'

createRoot(document.getElementById('root')).render(
    <BrowserRouter>
    <Routes>
      <Route path='/task' element={<Tasks/>} />
      <Route path='/signup' element={<Signup/>} />
      <Route element={<ProtectedRoute/>}>
        <Route path='/' element={<Workspace/>}/>
        <Route path="/workspace/:workspaceId/chat" element={<WorkspaceChat/>}/>
        <Route path="/add" element={<AddWorkspace/>}/>
        <Route path="/admin" element={<div>Admin Page</div>}/>
      </Route>
      <Route path='/login' element={<Login/>}/>
      <Route path='*' element={<Navigate to="/signup" replace/>}/>
      {/* <Route path='*' element={<Navigate to="/" replace />}/> */}
    </Routes>
  </BrowserRouter>
)

// build command
//docker build -t pulsework-ai .
//api testing