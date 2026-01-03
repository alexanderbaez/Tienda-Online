package ab.tienda_online.services.interfaces;

import ab.tienda_online.model.Categoria;
import ab.tienda_online.model.Pedido;
import ab.tienda_online.model.Producto;

import java.util.List;

public interface PedidoService {

    Pedido createPedido(Pedido pedido);
    List<Pedido> listarPedidoPorUsuario(Long usuarioId);

    // Agrega esto a tu interfaz PedidoService.java
    List<Pedido> obtenerTodosLosPedidos();
    Pedido actualizarEstado(Long id, String nuevoEstado);
    Pedido obtenerPorId(Long id);
    Pedido save(Pedido pedido);
    void eliminarPedido(Long id);
}
