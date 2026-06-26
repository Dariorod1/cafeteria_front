import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { cierreCajaService } from '../services/api';
import '../styles/Caja.css';

const Caja = () => {
  const { user } = useAuth();
  const [cajaAbierta, setCajaAbierta] = useState(null);
  const [cierresDelDia, setCierresDelDia] = useState([]);
  const [mostrarFormApertura, setMostrarFormApertura] = useState(false);
  const [mostrarFormCierre, setMostrarFormCierre] = useState(false);
  const [mostrarHistorial, setMostrarHistorial] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Estados del formulario de apertura
  const [montoInicial, setMontoInicial] = useState('');

  // Estados del formulario de cierre
  const [montoReal, setMontoReal] = useState('');
  const [observaciones, setObservaciones] = useState('');

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      await Promise.all([cargarCajaAbierta(), cargarCierresDelDia()]);
    } finally {
      setLoading(false);
    }
  };

  const cargarCajaAbierta = async () => {
    try {
      const response = await cierreCajaService.obtenerAbierta();
      setCajaAbierta(response.data);
    } catch (error) {
      if (error.response?.status !== 404) {
        setError('Error al cargar información de caja');
      }
      setCajaAbierta(null);
    }
  };

  const cargarCierresDelDia = async () => {
    try {
      const hoy = new Date().toISOString().split('T')[0];
      const response = await cierreCajaService.obtenerCierresDelDia(hoy);
      setCierresDelDia(response.data || []);
    } catch (err) {
      console.log('Error al cargar cierres del día:', err);
      setCierresDelDia([]);
    }
  };

  const abrirCaja = async (e) => {
    e.preventDefault();
    if (!montoInicial || parseFloat(montoInicial) < 0) {
      setError('Debe ingresar un monto inicial válido');
      return;
    }

    try {
      setError('');
      const response = await cierreCajaService.abrirCaja({
        montoInicial: parseFloat(montoInicial)
      });
      
      setCajaAbierta(response.data);
      setMostrarFormApertura(false);
      setMontoInicial('');
    } catch (error) {
      setError(error.response?.data || 'Error al abrir caja');
    }
  };

  const cerrarCaja = async (e) => {
    e.preventDefault();
    if (!montoReal || parseFloat(montoReal) < 0) {
      setError('Debe ingresar el monto real válido');
      return;
    }

    try {
      setError('');
      await cierreCajaService.cerrarCaja(cajaAbierta.id, {
        montoReal: parseFloat(montoReal),
        observaciones
      });
      
      setCajaAbierta(null);
      setMostrarFormCierre(false);
      setMontoReal('');
      setObservaciones('');
      
      // Recargar cierres del día después de cerrar
      await cargarCierresDelDia();
    } catch (error) {
      setError(error.response?.data || 'Error al cerrar caja');
    }
  };

  const formatearFecha = (fecha) => {
    return new Date(fecha).toLocaleString('es-ES');
  };

  const formatearHora = (fecha) => {
    return new Date(fecha).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  };

  const getIniciales = (nombre) => {
    if (!nombre) return '?';
    return nombre.split(' ').filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase();
  };

  const formatearMonto = (monto) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS'
    }).format(monto);
  };

  if (loading) {
    return <div className="caja-loading">Cargando información de caja...</div>;
  }

  return (
    <div className="caja-container">
      <div className="caja-header">
        <h1>Gestión de Caja</h1>
        <p>Cajero: <strong>{user.nombreCompleto}</strong></p>
      </div>

      {error && (
        <div className="caja-error">
          {error}
        </div>
      )}

      {cierresDelDia.length > 0 && (
        <section className="historial-caja">
          <button
            type="button"
            className={`historial-toggle ${mostrarHistorial ? 'open' : ''}`}
            onClick={() => setMostrarHistorial(!mostrarHistorial)}
            aria-expanded={mostrarHistorial}
          >
            <span className="historial-toggle-label">Cierres de hoy</span>
            <span className="historial-badge">{cierresDelDia.length}</span>
            <span className="historial-chevron" aria-hidden="true" />
          </button>

          {mostrarHistorial && (
            <div className="historial-lista">
              {cierresDelDia.map((cierre) => (
                <article key={cierre.id} className="cierre-ticket">
                  <header className="cierre-ticket-header">
                    <div className="cierre-avatar">{getIniciales(cierre.nombreCajero)}</div>
                    <div className="cierre-ticket-meta">
                      <strong>{cierre.nombreCajero}</strong>
                      <time dateTime={cierre.fechaCierre || cierre.fechaApertura}>
                        {cierre.fechaCierre
                          ? `Cerrado ${formatearHora(cierre.fechaCierre)}`
                          : `Abierto ${formatearHora(cierre.fechaApertura)}`}
                      </time>
                    </div>
                    <span className={`cierre-diff ${cierre.diferencia >= 0 ? 'positiva' : 'negativa'}`}>
                      {cierre.diferencia >= 0 ? '+' : ''}{formatearMonto(cierre.diferencia)}
                    </span>
                  </header>

                  <dl className="cierre-stats">
                    <div className="cierre-stat">
                      <dt>Inicial</dt>
                      <dd>{formatearMonto(cierre.montoInicial)}</dd>
                    </div>
                    <div className="cierre-stat">
                      <dt>Ventas</dt>
                      <dd>{formatearMonto(cierre.montoVentas)}</dd>
                    </div>
                    <div className="cierre-stat">
                      <dt>Esperado</dt>
                      <dd>{formatearMonto(cierre.montoEsperado)}</dd>
                    </div>
                    <div className="cierre-stat cierre-stat--real">
                      <dt>En caja</dt>
                      <dd>{formatearMonto(cierre.montoReal)}</dd>
                    </div>
                  </dl>

                  {cierre.observaciones && (
                    <p className="cierre-nota">{cierre.observaciones}</p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {!cajaAbierta ? (
        // No hay caja abierta
        <div className="caja-cerrada">
          <div className="caja-estado">
            <h2>Caja Cerrada</h2>
            <p>No hay una caja abierta actualmente.</p>
            <button 
              className="btn-abrir-caja"
              onClick={() => setMostrarFormApertura(true)}
            >
              Abrir Caja
            </button>
          </div>

          {mostrarFormApertura && (
            <div className="modal-overlay">
              <div className="modal-content">
                <div className="modal-header">
                  <h3>Abrir Caja</h3>
                  <button 
                    className="modal-close"
                    onClick={() => setMostrarFormApertura(false)}
                  >
                    ×
                  </button>
                </div>
                
                <form onSubmit={abrirCaja} className="form-apertura">
                  <div className="form-group">
                    <label htmlFor="montoInicial">Monto Inicial:</label>
                    <input
                      type="number"
                      id="montoInicial"
                      value={montoInicial}
                      onChange={(e) => setMontoInicial(e.target.value)}
                      step="0.01"
                      min="0"
                      required
                      placeholder="0.00"
                    />
                  </div>
                  
                  <div className="form-actions">
                    <button 
                      type="button" 
                      className="btn-cancelar"
                      onClick={() => setMostrarFormApertura(false)}
                    >
                      Cancelar
                    </button>
                    <button type="submit" className="btn-confirmar">
                      Abrir Caja
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      ) : (
        // Hay caja abierta
        <div className="caja-abierta">
          <div className="caja-info">
            <div className="info-card">
              <h2>Caja Abierta</h2>
              <div className="info-grid">
                <div className="info-item">
                  <span className="label">Fecha de Apertura:</span>
                  <span className="value">{formatearFecha(cajaAbierta.fechaApertura)}</span>
                </div>
                <div className="info-item">
                  <span className="label">Monto Inicial:</span>
                  <span className="value">{formatearMonto(cajaAbierta.montoInicial)}</span>
                </div>
                <div className="info-item">
                  <span className="label">Monto Esperado:</span>
                  <span className="value">{formatearMonto(cajaAbierta.montoEsperado)}</span>
                </div>
                <div className="info-item">
                  <span className="label">Estado:</span>
                  <span className="value status-abierto">{cajaAbierta.estado}</span>
                </div>
              </div>
            </div>

            <button 
              className="btn-cerrar-caja"
              onClick={() => setMostrarFormCierre(true)}
            >
              Cerrar Caja
            </button>
          </div>

          {mostrarFormCierre && (
            <div className="modal-overlay">
              <div className="modal-content">
                <div className="modal-header">
                  <h3>Cerrar Caja</h3>
                  <button 
                    className="modal-close"
                    onClick={() => setMostrarFormCierre(false)}
                  >
                    ×
                  </button>
                </div>
                
                <div className="resumen-caja">
                  <h4>Resumen del Día</h4>
                  <div className="resumen-grid">
                    <div className="resumen-item">
                      <span>Monto Inicial:</span>
                      <span>{formatearMonto(cajaAbierta.montoInicial)}</span>
                    </div>
                    <div className="resumen-item">
                      <span>Monto Esperado:</span>
                      <span>{formatearMonto(cajaAbierta.montoEsperado)}</span>
                    </div>
                  </div>
                </div>

                <form onSubmit={cerrarCaja} className="form-cierre">
                  <div className="form-group">
                    <label htmlFor="montoReal">Monto Real en Caja:</label>
                    <input
                      type="number"
                      id="montoReal"
                      value={montoReal}
                      onChange={(e) => setMontoReal(e.target.value)}
                      step="0.01"
                      min="0"
                      required
                      placeholder="0.00"
                    />
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="observaciones">Observaciones (opcional):</label>
                    <textarea
                      id="observaciones"
                      value={observaciones}
                      onChange={(e) => setObservaciones(e.target.value)}
                      placeholder="Ingrese cualquier observación sobre el cierre de caja..."
                      rows="3"
                    />
                  </div>
                  
                  <div className="form-actions">
                    <button 
                      type="button" 
                      className="btn-cancelar"
                      onClick={() => setMostrarFormCierre(false)}
                    >
                      Cancelar
                    </button>
                    <button type="submit" className="btn-confirmar">
                      Cerrar Caja
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Caja;