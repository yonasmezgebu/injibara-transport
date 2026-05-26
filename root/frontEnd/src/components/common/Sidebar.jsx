import React, { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'

const menuConfig = {
  transport_manager: {
    label: 'Transport Manager',
    accentColor: '#6366f1',
    sections: [
      {
        title: 'Operations',
        items: [
          { path: '/dashboard', label: 'Dashboard', exact: true },
          { path: '/trips', label: 'All Trips' },
          { path: '/trips/new', label: 'Create Trip' },
          { path: '/requests', label: 'Requests' },
        ]
      },
      {
        title: 'Fleet',
        items: [
          { path: '/drivers', label: 'Drivers' },
          { path: '/vehicles', label: 'Vehicles' },
        ]
      },
      {
        title: 'Analytics',
        items: [
          { path: '/reports', label: 'Reports' },
          { path: '/driver-performance', label: 'Driver Performance' },
        ]
      }
    ]
  },
  fleet_officer: {
    label: 'Fleet Officer',
    accentColor: '#0ea5e9',
    sections: [
      {
        title: 'Fleet',
        items: [
          { path: '/dashboard', label: 'Dashboard', exact: true },
          { path: '/vehicles', label: 'All Vehicles' },
          { path: '/vehicles/new', label: 'Add Vehicle' },
        ]
      },
      {
        title: 'Fuel & Maintenance',
        items: [
          { path: '/fuel', label: 'Fuel Logs' },
          { path: '/maintenance', label: 'Maintenance' },
        ]
      },
      {
        title: 'Documents',
        items: [
          { path: '/documents', label: 'Upload Docs' },
        ]
      }
    ]
  },
  driver: {
    label: 'Driver',
    accentColor: '#10b981',
    sections: [
      {
        title: 'My Work',
        items: [
          { path: '/dashboard', label: 'Dashboard', exact: true },
          { path: '/my-trips', label: 'My Trips' },
          { path: '/incidents/new', label: 'Report Incident' },
          { path: '/vehicle-report', label: 'Vehicle Report' },
        ]
      }
    ]
  },
  staff: {
    label: 'Department Head',
    accentColor: '#f59e0b',
    sections: [
      {
        title: 'Transport',
        items: [
          { path: '/dashboard', label: 'Dashboard', exact: true },
          { path: '/schedule', label: 'Schedule' },
          { path: '/request-transport', label: 'Request Trip' },
          { path: '/feedback/new', label: 'Feedback' },
        ]
      }
    ]
  },
  department_head: {
    label: 'Department Head',
    accentColor: '#f59e0b',
    sections: [
      {
        title: 'Transport',
        items: [
          { path: '/dashboard', label: 'Dashboard', exact: true },
          { path: '/schedule', label: 'Schedule' },
          { path: '/request-transport', label: 'Request Trip' },
          { path: '/feedback/new', label: 'Feedback' },
        ]
      }
    ]
  },
  student: {
    label: 'Student',
    accentColor: '#8b5cf6',
    sections: [
      {
        title: 'My Transport',
        items: [
          { path: '/dashboard', label: 'Dashboard', exact: true },
          { path: '/student-schedule', label: 'Schedule' },
          { path: '/student-feedback', label: 'Feedback' },
        ]
      }
    ]
  },
  gate_guard: {
    label: 'Gate Guard',
    accentColor: '#ef4444',
    sections: [
      {
        title: 'Gate Control',
        items: [
          { path: '/dashboard', label: 'Dashboard', exact: true },
          { path: '/gate', label: 'Gate Schedule' },
        ]
      }
    ]
  },
  university_admin: {
    label: 'University Admin',
    accentColor: '#ec4899',
    sections: [
      {
        title: 'Administration',
        items: [
          { path: '/dashboard', label: 'Dashboard', exact: true },
          { path: '/admin-users', label: 'Users' },
          { path: '/admin-audit-logs', label: 'Audit Logs' },
        ]
      },
      {
        title: 'Analytics',
        items: [
          { path: '/admin-reports', label: 'Reports' },
        ]
      }
    ]
  }
}

const Sidebar = () => {
  const { user } = useAuth()
  const role = user?.role_name
  const config = menuConfig[role] || menuConfig.staff
  const [collapsed, setCollapsed] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const accent = config.accentColor

  const sidebarWidth = collapsed ? 64 : 240

  return (
    <>
      <aside style={{
        position: 'fixed',
        top: 60,
        left: 0,
        width: sidebarWidth,
        height: 'calc(100vh - 60px)',
        background: '#0f172a',
        borderRight: '1px solid #1e293b',
        overflowY: 'auto',
        overflowX: 'hidden',
        transition: 'width 0.25s ease',
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        padding: collapsed ? '12px 8px' : '12px',
        boxSizing: 'border-box',
      }}>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? 'Expand' : 'Collapse'}
          style={{
            width: '100%',
            background: 'transparent',
            border: 'none',
            borderRadius: 6,
            color: '#64748b',
            cursor: 'pointer',
            padding: '6px',
            marginBottom: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-end',
            fontSize: '0.75rem',
            transition: 'color 0.2s',
          }}
          onMouseEnter={e => e.currentTarget.style.color = '#94a3b8'}
          onMouseLeave={e => e.currentTarget.style.color = '#64748b'}
        >
          {collapsed ? '»' : '« Collapse'}
        </button>

        {/* Role label & Search */}
        {!collapsed && (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            padding: '6px 8px',
            marginBottom: 12,
            borderBottom: '1px solid #1e293b',
            paddingBottom: 16,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{
                width: 8, height: 8,
                borderRadius: '50%',
                background: accent,
                flexShrink: 0,
              }} />
              <span style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                color: accent,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                whiteSpace: 'nowrap',
              }}>
                {config.label}
              </span>
            </div>
            
            <input 
              type="text" 
              placeholder="Search..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
                padding: '8px 12px',
                borderRadius: '8px',
                color: '#f8fafc',
                fontSize: '0.85rem',
                outline: 'none',
                transition: 'border-color 0.2s',
              }}
              onFocus={(e) => e.target.style.borderColor = accent}
              onBlur={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
            />
          </div>
        )}

        {/* Sections */}
        <div style={{ flex: 1 }}>
          {config.sections.map(section => {
            const filteredItems = section.items.filter(item => 
              item.label.toLowerCase().includes(searchQuery.toLowerCase())
            );
            
            if (filteredItems.length === 0) return null;
            
            return (
              <div key={section.title} style={{ marginBottom: 8 }}>
                {filteredItems.map(item => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={!!item.exact}
                    title={collapsed ? item.label : undefined}
                    style={({ isActive }) => ({
                      display: 'flex',
                      alignItems: 'center',
                      gap: collapsed ? 0 : 10,
                      justifyContent: collapsed ? 'center' : 'flex-start',
                      padding: collapsed ? '10px 0' : '10px 12px',
                      marginBottom: 6,
                      borderRadius: 8,
                      textDecoration: 'none',
                      background: isActive ? `linear-gradient(135deg, ${accent}e6, ${accent}99)` : 'transparent',
                      boxShadow: isActive ? `0 4px 12px ${accent}40` : 'none',
                      transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      border: isActive ? `1px solid ${accent}` : '1px solid transparent'
                    })}
                    onMouseEnter={e => {
                      if (e.currentTarget.style.background === 'transparent' || e.currentTarget.style.background === '') {
                        e.currentTarget.style.background = 'rgba(255,255,255,0.04)'
                        e.currentTarget.style.transform = 'translateX(4px)'
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)'
                      }
                    }}
                    onMouseLeave={e => {
                      if (!e.currentTarget.className.includes('active')) {
                        // Note: using checking logic based on background matching what we set on hover
                        if (e.currentTarget.style.background === 'rgba(255, 255, 255, 0.04)') {
                          e.currentTarget.style.background = 'transparent'
                          e.currentTarget.style.transform = 'translateX(0)'
                          e.currentTarget.style.borderColor = 'transparent'
                        }
                      }
                    }}
                  >
                    {({ isActive }) => (
                      !collapsed && (
                        <span style={{
                          fontWeight: isActive ? 700 : 500,
                          fontSize: '0.9rem',
                          letterSpacing: '0.02em',
                          color: isActive ? '#ffffff' : '#94a3b8',
                          transition: 'color 0.2s ease'
                        }}>
                          {item.label}
                        </span>
                      )
                    )}
                  </NavLink>
                ))}
              </div>
            );
          })}
        </div>

        {/* Help Menu */}
        <div style={{
          marginTop: 'auto',
          paddingTop: '16px',
          borderTop: '1px solid #1e293b',
        }}>
          {!collapsed && (
            <div style={{
              fontSize: '0.65rem',
              fontWeight: 700,
              color: '#475569',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              padding: '4px 8px',
              marginBottom: 8,
            }}>
              Help & Docs
            </div>
          )}
          {[
            { href: '/docs/user_manual.pdf', label: 'User Manual', file: 'User_Manual.pdf' },
            { href: '/docs/quick_start_guide.pdf', label: 'Quick Start', file: 'Quick_Start_Guide.pdf' },
            { href: '/docs/admin_guide.pdf', label: 'Admin Guide', file: 'Administrator_Guide.pdf' },
          ].map(doc => (
            <a key={doc.href} href={doc.href} download={doc.file} title={collapsed ? doc.label : undefined} style={{
              display: 'flex', alignItems: 'center', gap: collapsed ? 0 : '0.6rem',
              justifyContent: collapsed ? 'center' : 'flex-start',
              padding: collapsed ? '8px 0' : '8px 10px',
              marginBottom: 4, borderRadius: 6, textDecoration: 'none',
              color: '#94a3b8', fontSize: '0.85rem', transition: 'all 0.2s ease',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.03)'
              e.currentTarget.style.color = '#f1f5f9'
              e.currentTarget.style.transform = 'translateX(4px)'
              e.currentTarget.style.letterSpacing = '0.02em'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'transparent'
              e.currentTarget.style.color = '#94a3b8'
              e.currentTarget.style.transform = 'translateX(0)'
              e.currentTarget.style.letterSpacing = 'normal'
            }}>
              {collapsed ? (
                <span style={{ 
                  fontWeight: 700, fontSize: '0.75rem', color: '#64748b',
                  background: 'rgba(255,255,255,0.05)', width: 24, height: 24,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 6
                }}>
                  {doc.label.charAt(0)}
                </span>
              ) : (
                <span style={{ fontWeight: 500 }}>
                  {doc.label}
                </span>
              )}
            </a>
          ))}
        </div>
      </aside>

      {/* Adjust content margin dynamically */}
      <style>{`.content { margin-left: ${sidebarWidth}px !important; }`}</style>
    </>
  )
}

export default Sidebar