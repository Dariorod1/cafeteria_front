import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { productosService } from '../services/api';
import Mesas from './Mesas';
import Pedidos from './Pedidos';
import Caja from './Caja';
import ThemeToggle from '../components/ThemeToggle';
import {
  IconPackage,
  IconArmchair,
  IconClipboard,
  IconWallet,
  IconBarChart,
  IconLogOut,
} from '../components/Icons';
import '../styles/Dashboard.css';

const NAV_ITEMS = [
  { id: 'productos', label: 'Productos', Icon: IconPackage },
  { id: 'mesas', label: 'Mesas', Icon: IconArmchair },
  { id: 'pedidos', label: 'Pedidos', Icon: IconClipboard },
];

function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [seccionActiva, setSeccionActiva] = useState('mesas');

  const puedeVerCaja = user?.rol === 'Cajero' || user?.rol === 'Encargado' || user?.rol === 'Administrador';
  const puedeVerReportes = user?.rol === 'Encargado' || user?.rol === 'Administrador';

  const navItems = [
    ...NAV_ITEMS,
    ...(puedeVerCaja ? [{ id: 'caja', label: 'Caja', Icon: IconWallet }] : []),
    ...(puedeVerReportes ? [{ id: 'reportes', label: 'Reportes', Icon: IconBarChart }] : []),
  ];

  useEffect(() => {
    cargarProductos();
  }, []);

  const cargarProductos = async () => {
    try {
      setLoading(true);
      const response = await productosService.obtenerTodos();
      setProductos(response.data);
      setError(null);
    } catch (err) {
      setError('Error al cargar productos');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderNavButton = (item, variant) => {
    const { id, label, Icon } = item;
    const isActive = seccionActiva === id;
    return (
      <button
        key={id}
        type="button"
        className={`nav-btn nav-btn--${variant} ${isActive ? 'active' : ''}`}
        onClick={() => setSeccionActiva(id)}
        aria-current={isActive ? 'page' : undefined}
      >
        <Icon size={variant === 'bottom' ? 22 : 18} />
        <span>{label}</span>
      </button>
    );
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="header-content">
          <h1>Cafetería</h1>
          <div className="header-actions">
            <span className="user-name">{user?.nombreCompleto}</span>
            <ThemeToggle compact />
            <button type="button" onClick={handleLogout} className="btn-logout" aria-label="Cerrar sesión">
              <IconLogOut size={18} />
              <span className="btn-logout-text">Salir</span>
            </button>
          </div>
        </div>
      </header>

      <div className="dashboard-main">
        <nav className="sidebar" aria-label="Navegación principal">
          <ul>
            {navItems.map(item => (
              <li key={item.id}>{renderNavButton(item, 'sidebar')}</li>
            ))}
          </ul>
        </nav>

        <main className="content">
          {seccionActiva === 'productos' && (
            <div className="seccion-productos">
              <h2>Productos</h2>
              {loading && <p className="loading-text">Cargando...</p>}
              {error && <p className="error">{error}</p>}
              {!loading && !error && (
                <div className="productos-grid">
                  {productos.map(producto => (
                    <div key={producto.id} className="producto-card">
                      <h3>{producto.nombre}</h3>
                      <p>{producto.descripcion}</p>
                      <div className="producto-info">
                        <span className="precio">${producto.precio}</span>
                        <span className="categoria">{producto.categoria}</span>
                      </div>
                      <p className="stock">Stock: {producto.cantidadStock}</p>
                      <button type="button" className="btn-agregar">Agregar a pedido</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {seccionActiva === 'mesas' && <Mesas />}
          {seccionActiva === 'pedidos' && <Pedidos />}

          {seccionActiva === 'reportes' && (
            <div className="seccion-reportes">
              <h2>Reportes</h2>
              <p className="placeholder-text">Reportes y análisis (próximamente)</p>
            </div>
          )}

          {seccionActiva === 'caja' && <Caja />}
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Navegación móvil">
        {navItems.map(item => renderNavButton(item, 'bottom'))}
      </nav>
    </div>
  );
}

export default Dashboard;
