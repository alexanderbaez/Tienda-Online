package ab.tienda_online.services.implementation;

import ab.tienda_online.model.*;
import ab.tienda_online.repository.CarritoRepository;
import ab.tienda_online.repository.ProductRepository;
import ab.tienda_online.repository.UsuarioRepository;
import ab.tienda_online.services.interfaces.CarritoService;
import ab.tienda_online.services.interfaces.PedidoService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class CarritoServiceImpl implements CarritoService {

    private final CarritoRepository carritoRepository;
    private final ProductRepository productRepository;
    private final UsuarioRepository usuarioRepository;
    private final PedidoService pedidoService; // Inyectamos tu servicio existente

    public CarritoServiceImpl(CarritoRepository carritoRepository,
                          ProductRepository productRepository,
                          UsuarioRepository usuarioRepository,
                          PedidoService pedidoService) {
        this.carritoRepository = carritoRepository;
        this.productRepository = productRepository;
        this.usuarioRepository = usuarioRepository;
        this.pedidoService = pedidoService;
    }

    @Transactional
    public Carrito obtenerOCrearCarrito(Long usuarioId) {
        return carritoRepository.findByUsuarioId(usuarioId).orElseGet(() -> {
            Usuario usuario = usuarioRepository.findById(usuarioId)
                    .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));
            Carrito nuevoCarrito = new Carrito();
            nuevoCarrito.setUsuario(usuario);
            return carritoRepository.save(nuevoCarrito);
        });
    }

    @Transactional
    public Carrito agregarProducto(Long usuarioId, Long productoId, Integer cantidad) {
        Carrito carrito = obtenerOCrearCarrito(usuarioId);
        Producto producto = productRepository.findById(productoId)
                .orElseThrow(() -> new RuntimeException("Producto no encontrado"));

        // Buscar si el producto ya está en el carrito
        carrito.getItems().stream()
                .filter(item -> item.getProducto().getId().equals(productoId))
                .findFirst()
                .ifPresentOrElse(
                        item -> item.setCantidad(item.getCantidad() + cantidad),
                        () -> {
                            CarritoItem nuevoItem = new CarritoItem();
                            nuevoItem.setProducto(producto);
                            nuevoItem.setCantidad(cantidad);
                            nuevoItem.setCarrito(carrito);
                            carrito.getItems().add(nuevoItem);
                        }
                );

        return carritoRepository.save(carrito);
    }

    @Transactional
    public Pedido convertirCarritoEnPedido(Long usuarioId) {
        Carrito carrito = carritoRepository.findByUsuarioId(usuarioId)
                .orElseThrow(() -> new RuntimeException("Carrito no encontrado"));

        if (carrito.getItems().isEmpty()) {
            throw new RuntimeException("El carrito está vacío");
        }

        // 1. Mapeamos CarritoItem a tu PedidoDetalle existente
        Pedido nuevoPedido = new Pedido();
        nuevoPedido.setUsuario(carrito.getUsuario());

        List<PedidoDetalle> detalles = carrito.getItems().stream().map(item -> {
            PedidoDetalle detalle = new PedidoDetalle();
            detalle.setProducto(item.getProducto());
            detalle.setCantidad(item.getCantidad());
            detalle.setPedido(nuevoPedido);
            return detalle;
        }).collect(Collectors.toList());

        nuevoPedido.setDetalles(detalles);

        // 2. Ejecutamos TU lógica de PedidoServiceImpl (Stock, Email, Total, PDF)
        Pedido pedidoFinalizado = pedidoService.createPedido(nuevoPedido);

        // 3. Vaciamos el carrito después del éxito
        carrito.getItems().clear();
        carritoRepository.save(carrito);

        return pedidoFinalizado;
    }

    @Transactional
    public void limpiarCarrito(Long usuarioId) {
        carritoRepository.findByUsuarioId(usuarioId).ifPresent(carrito -> {
            carrito.getItems().clear();
            carritoRepository.save(carrito);
        });
    }

    @Override
    @Transactional
    public Carrito eliminarProducto(Long usuarioId, Long productoId) {
        // 1. Buscamos el carrito del usuario
        Carrito carrito = carritoRepository.findByUsuarioId(usuarioId)
                .orElseThrow(() -> new RuntimeException("Carrito no encontrado para el usuario: " + usuarioId));

        // 2. Buscamos el item que contiene ese producto específico
        // Usamos removeIf para quitar el item de la lista de la entidad Carrito
        boolean removido = carrito.getItems().removeIf(item ->
                item.getProducto().getId().equals(productoId)
        );

        if (removido) {
            // 3. Guardamos el carrito actualizado.
            // Gracias al 'orphanRemoval = true' en la entidad Carrito,
            // el item se borrará automáticamente de la tabla 'carrito_items'.
            return carritoRepository.save(carrito);
        } else {
            throw new RuntimeException("El producto no estaba en el carrito");
        }
    }
}