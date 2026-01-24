package ab.tienda_online.services.interfaces;

import ab.tienda_online.model.Carrito;
import ab.tienda_online.model.Pedido;

public interface CarritoService {

    Carrito agregarProducto(Long usuarioId, Long productoId, Integer cantidad);
    void limpiarCarrito(Long usuarioId);
    Pedido convertirCarritoEnPedido(Long usuarioId);
    Carrito obtenerOCrearCarrito(Long usuarioId);
    Carrito eliminarProducto(Long usuarioId, Long productoId);
}
