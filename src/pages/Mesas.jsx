import React, { useState, useEffect } from 'react';
import { mesasService } from '../services/api';
import ModalPedido from '../components/ModalPedido';
import { IconUsers } from '../components/Icons';
import '../styles/Mesas.css';
import '../styles/FilterGrid.css';

function Mesas() {
  const [mesas, setMesas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtro, setFiltro] = useState('Todas');
  const [mesaSeleccionada, setMesaSeleccionada] = useState(null);

  useEffect(() => {
    cargarMesas();
  }, []);

  const cargarMesas = async () => {
    try {
      setLoading(true);
      const response = await mesasService.obtenerTodas();
      const mesasArray = Array.isArray(response) ? response : (response.data || []);
      setMesas(mesasArray);
    } catch (err) {
      setError('Error al cargar las mesas');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const abrirModalPedido = (mesa) => {
    setMesaSeleccionada(mesa);
  };

  const cerrarModalPedido = () => {
    setMesaSeleccionada(null);
  };

  const alCrearPedido = () => {
    cargarMesas();
  };

  const mesasFiltradas = filtro === 'Todas'
    ? mesas
    : mesas.filter(mesa => mesa.estado === filtro);

  const contadores = {
    Disponible: mesas.filter(m => m.estado === 'Disponible').length,
    Ocupada: mesas.filter(m => m.estado === 'Ocupada').length,
    Reservada: mesas.filter(m => m.estado === 'Reservada').length,
  };

  const agruparPorPiso = () => {
    const agrupadas = {};
    mesasFiltradas.forEach(mesa => {
      if (!agrupadas[mesa.ubicacionPiso]) {
        agrupadas[mesa.ubicacionPiso] = [];
      }
      agrupadas[mesa.ubicacionPiso].push(mesa);
    });
    return agrupadas;
  };

  const getEstadoColor = (estado) => {
    switch (estado) {
      case 'Disponible': return 'disponible';
      case 'Ocupada': return 'ocupada';
      case 'Reservada': return 'reservada';
      default: return 'disponible';
    }
  };

  const filtros = [
    { key: 'Todas', label: 'Todas', count: mesas.length },
    { key: 'Disponible', label: 'Libres', count: contadores.Disponible, className: 'filtro-disponible' },
    { key: 'Ocupada', label: 'Ocupadas', count: contadores.Ocupada, className: 'filtro-ocupada' },
    { key: 'Reservada', label: 'Reservadas', count: contadores.Reservada, className: 'filtro-reservada' },
  ];

  if (loading) return <div className="mesas-loading">Cargando mesas...</div>;

  return (
    <div className="mesas-container">
      <div className="mesas-top">
        <h1>Mesas</h1>
        <div className="mesas-resumen">
          <span className="resumen-chip disponible">{contadores.Disponible} libres</span>
          <span className="resumen-chip ocupada">{contadores.Ocupada} ocupadas</span>
          <span className="resumen-chip reservada">{contadores.Reservada} reservadas</span>
        </div>
      </div>

      <div className="mesas-filtros-wrapper">
        <div className="filter-grid mesas-filtros" role="tablist" aria-label="Filtrar mesas">
          {filtros.map(({ key, label, count, className }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filtro === key}
              className={`filter-grid-btn ${className || ''} ${filtro === key ? 'active' : ''}`}
              onClick={() => setFiltro(key)}
            >
              {label}
              <span className="filter-grid-count">{count}</span>
            </button>
          ))}
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="mesas-grid-wrapper">
        {Object.entries(agruparPorPiso()).map(([piso, mesasDelPiso]) => (
          <section key={piso} className="piso-section">
            <h2 className="piso-titulo">{piso}</h2>
            <div className="mesas-grid">
              {mesasDelPiso.map(mesa => (
                <button
                  key={mesa.id}
                  type="button"
                  className={`mesa-card ${getEstadoColor(mesa.estado)}`}
                  onClick={() => abrirModalPedido(mesa)}
                  aria-label={`Mesa ${mesa.numero}, ${mesa.estado}, ${mesa.capacidad} personas`}
                >
                  <div className="mesa-numero">{mesa.numero}</div>
                  <div className="mesa-estado">{mesa.estado}</div>
                  <div className="mesa-capacidad">
                    <IconUsers size={14} />
                    <span>{mesa.capacidad}</span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ))}

        {mesasFiltradas.length === 0 && (
          <div className="mesas-vacio">
            <p>No hay mesas con este estado</p>
          </div>
        )}
      </div>

      {mesaSeleccionada && (
        <ModalPedido
          mesa={mesaSeleccionada}
          onClose={cerrarModalPedido}
          onPedidoCreado={alCrearPedido}
        />
      )}
    </div>
  );
}

export default Mesas;
