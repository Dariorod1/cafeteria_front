import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { productosService, pedidosService } from '../services/api';
import { IconUser, IconSearch, IconTrash, IconX } from '../components/Icons';
import '../styles/ModalPedido.css';

function ModalPedido({ mesa, onClose, onPedidoCreado }) {
  const { user } = useAuth();
  const [productos, setProductos] = useState([]);
  const [productosFiltrados, setProductosFiltrados] = useState([]);
  const [busquedaProducto, setBusquedaProducto] = useState('');
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [esParaLlevar, setEsParaLlevar] = useState(false);
  const [notas, setNotas] = useState('');
  const [creando, setCreando] = useState(false);

  useEffect(() => {
    cargarProductos();
  }, []);

  const cargarProductos = async () => {
    try {
      const response = await productosService.obtenerTodos();
      const productosArray = Array.isArray(response) ? response : (response.data || []);
      setProductos(productosArray);
      setProductosFiltrados(productosArray);
    } catch (err) {
      setError('Error al cargar productos');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filtrarProductos = (termino) => {
    setBusquedaProducto(termino);
    if (termino.trim() === '') {
      setProductosFiltrados([]);
      setMostrarSugerencias(false);
    } else {
      const filtered = productos.filter(producto =>
        producto.nombre.toLowerCase().includes(termino.toLowerCase()) ||
        producto.categoria.toLowerCase().includes(termino.toLowerCase())
      );
      setProductosFiltrados(filtered.slice(0, 5));
      setMostrarSugerencias(true);
    }
  };

  const seleccionarProducto = (producto) => {
    agregarItem(producto);
    setBusquedaProducto('');
    setMostrarSugerencias(false);
    setProductosFiltrados([]);
  };

  const agregarItem = (producto) => {
    const itemExistente = items.find(i => i.productoId === producto.id);
    if (itemExistente) {
      setItems(items.map(i =>
        i.productoId === producto.id
          ? { ...i, cantidad: i.cantidad + 1 }
          : i
      ));
    } else {
      setItems([...items, {
        productoId: producto.id,
        nombreProducto: producto.nombre,
        precio: producto.precio,
        cantidad: 1
      }]);
    }
  };

  const removerItem = (productoId) => {
    setItems(items.filter(i => i.productoId !== productoId));
  };

  const cambiarCantidad = (productoId, cantidad) => {
    if (cantidad <= 0) {
      removerItem(productoId);
    } else {
      setItems(items.map(i =>
        i.productoId === productoId
          ? { ...i, cantidad }
          : i
      ));
    }
  };

  const calcularTotal = () => {
    return items.reduce((total, item) => total + (item.precio * item.cantidad), 0).toFixed(2);
  };

  const crearPedido = async () => {
    if (items.length === 0) {
      setError('Debe agregar al menos un producto');
      return;
    }

    setCreando(true);
    setError('');

    try {
      const pedidoData = {
        usuarioId: user.id,
        mesaId: mesa.id,
        articulos: items.map(item => ({
          productoId: item.productoId,
          cantidad: item.cantidad,
          precioUnitario: item.precio
        })),
        esParaLlevar,
        notas,
        metodoPago: 'Efectivo'
      };

      await pedidosService.crear(pedidoData);
      onPedidoCreado();
      onClose();
    } catch (err) {
      setError(err.message || 'Error al crear el pedido');
      console.error(err);
    } finally {
      setCreando(false);
    }
  };

  return (
    <div className="modal-overlay modal-pedido" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Mesa {mesa.numero}</h2>
          <button type="button" className="btn-close" onClick={onClose} aria-label="Cerrar">
            <IconX size={22} />
          </button>
        </div>

        <div className="modal-usuario-info">
          <IconUser size={16} />
          <span className="nombre-mozo">{user?.nombreCompleto}</span>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="modal-body">
          <div className="seccion-productos">
            <h3>Agregar producto</h3>
            {loading ? (
              <p className="loading-productos">Cargando...</p>
            ) : (
              <div className="buscador-container">
                <div className="buscador-input-container">
                  <input
                    type="text"
                    className="buscador-productos"
                    placeholder="Buscar por nombre..."
                    value={busquedaProducto}
                    onChange={(e) => filtrarProductos(e.target.value)}
                    onFocus={() => busquedaProducto && setMostrarSugerencias(true)}
                    autoComplete="off"
                  />
                  <span className="icono-buscar"><IconSearch size={18} /></span>
                </div>

                {mostrarSugerencias && productosFiltrados.length > 0 && (
                  <ul className="sugerencias-lista" role="listbox">
                    {productosFiltrados.map(producto => (
                      <li key={producto.id} role="option">
                        <button
                          type="button"
                          className="sugerencia-item"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => seleccionarProducto(producto)}
                        >
                          <span className="sugerencia-nombre">{producto.nombre}</span>
                          <span className="sugerencia-meta">
                            <span className="sugerencia-categoria">{producto.categoria}</span>
                            <span className="sugerencia-precio">${producto.precio}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {mostrarSugerencias && busquedaProducto && productosFiltrados.length === 0 && (
                  <p className="sin-resultados">Sin resultados para "{busquedaProducto}"</p>
                )}
              </div>
            )}
          </div>

          <div className="seccion-pedido">
            <div className="seccion-pedido-header">
              <h3>Pedido</h3>
              {items.length > 0 && (
                <span className="items-count">{items.length} {items.length === 1 ? 'item' : 'items'}</span>
              )}
            </div>
            {items.length === 0 ? (
              <p className="sin-items">Agregá productos desde el buscador</p>
            ) : (
              <ul className="items-lista">
                {items.map(item => (
                  <li key={item.productoId} className="item-pedido">
                    <div className="item-pedido-top">
                      <span className="item-nombre">{item.nombreProducto}</span>
                      <button
                        type="button"
                        onClick={() => removerItem(item.productoId)}
                        className="btn-remover"
                        aria-label="Quitar producto"
                      >
                        <IconTrash size={15} />
                      </button>
                    </div>
                    <div className="item-pedido-bottom">
                      <span className="item-precio-unit">${item.precio.toFixed(2)} c/u</span>
                      <div className="item-stepper">
                        <button
                          type="button"
                          onClick={() => cambiarCantidad(item.productoId, item.cantidad - 1)}
                          className="btn-cantidad"
                          aria-label="Menos"
                        >
                          −
                        </button>
                        <span className="cantidad-display">{item.cantidad}</span>
                        <button
                          type="button"
                          onClick={() => cambiarCantidad(item.productoId, item.cantidad + 1)}
                          className="btn-cantidad"
                          aria-label="Más"
                        >
                          +
                        </button>
                      </div>
                      <span className="item-subtotal">${(item.precio * item.cantidad).toFixed(2)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="modal-opciones">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={esParaLlevar}
              onChange={(e) => setEsParaLlevar(e.target.checked)}
            />
            Para llevar
          </label>
          <textarea
            placeholder="Notas..."
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            className="notas-input"
            rows={2}
          />
        </div>

        <div className="modal-footer">
          <div className="total-section">
            <span className="label-total">Total</span>
            <span className="valor-total">${calcularTotal()}</span>
          </div>
          <div className="botones">
            <button
              type="button"
              className="btn-cancelar"
              onClick={onClose}
              disabled={creando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn-confirmar"
              onClick={crearPedido}
              disabled={creando || items.length === 0}
            >
              {creando ? 'Creando...' : 'Confirmar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ModalPedido;
