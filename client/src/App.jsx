import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Dashboard } from './pages/Dashboard';
import { NewProject } from './pages/NewProject';
import { ProjectDetail } from './pages/ProjectDetail';
import { ClientExport } from './pages/ClientExport';

function NavLink({ to, children }) {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link
      to={to}
      className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
        isActive
          ? 'bg-teal-700 text-white'
          : 'text-teal-100 hover:bg-teal-600 hover:text-white'
      }`}
    >
      {children}
    </Link>
  );
}

function Layout({ children }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-teal-600 shadow-sm no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center space-x-4">
              <Link to="/" className="text-white font-semibold text-lg">
                Data Request Tracker
              </Link>
              <div className="flex items-center space-x-1">
                <NavLink to="/">Dashboard</NavLink>
              </div>
            </div>
            <Link
              to="/projects/new"
              className="bg-white text-teal-600 px-4 py-1.5 rounded-md text-sm font-medium hover:bg-teal-50 transition-colors"
            >
              New Project
            </Link>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/projects/new" element={<NewProject />} />
          <Route path="/projects/:id" element={<ProjectDetail />} />
          <Route path="/projects/:id/export" element={<ClientExport />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
