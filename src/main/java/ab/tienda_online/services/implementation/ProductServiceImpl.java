package ab.tienda_online.services.implementation;

import ab.tienda_online.model.Producto;
import ab.tienda_online.model.ProductoImagen;
import ab.tienda_online.repository.ProductRepository;
import ab.tienda_online.services.interfaces.ProductService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;

    public ProductServiceImpl(ProductRepository productRepository){
        this.productRepository = productRepository;
    }

    // ... (Mantén tus otros métodos igual) ...

    @Override
    @Transactional
    public void actualizarGaleria(Long id, List<String> urls) {
        productRepository.findById(id).ifPresent(producto -> {
            // 1. Limpiamos la galería actual
            producto.getImagenes().clear();

            // 2. Creamos y vinculamos las nuevas imágenes a partir de las URLs
            if (urls != null) {
                urls.forEach(url -> {
                    ProductoImagen nuevaImg = new ProductoImagen();
                    nuevaImg.setUrl(url);
                    nuevaImg.setProducto(producto);
                    producto.getImagenes().add(nuevaImg);
                });
            }

            // 3. Guardamos los cambios
            productRepository.save(producto);
        });
    }

    // ... (El resto de tus overrides: findAll, findById, save, delete, update, etc.) ...

    @Override
    public List<Producto> findAll() { return productRepository.findAll(); }

    @Override
    public Producto findById(Long id) { return productRepository.findById(id).orElse(null); }

    @Override
    @Transactional
    public Producto save(Producto producto) {
        if (producto.getImagenes() != null) {
            producto.getImagenes().forEach(img -> img.setProducto(producto));
        }
        return productRepository.save(producto);
    }

    @Override
    public void delete(Long id) {
        productRepository.findById(id).ifPresent(producto -> {
            boolean estadoActual = Boolean.TRUE.equals(producto.getActivo());
            producto.setActivo(!estadoActual);
            productRepository.save(producto);
        });
    }

    @Override
    @Transactional
    public Producto update(Long id, Producto productoDetalles) {
        return productRepository.findById(id).map(producto -> {
            producto.setNombre(productoDetalles.getNombre());
            producto.setDescripcion(productoDetalles.getDescripcion());
            producto.setPrecio(productoDetalles.getPrecio());
            producto.setStock(productoDetalles.getStock());
            producto.setImagenUrl(productoDetalles.getImagenUrl());
            producto.setActivo(productoDetalles.getActivo());
            producto.setDestacado(productoDetalles.getDestacado());

            if (productoDetalles.getCategoria() != null) {
                producto.setCategoria(productoDetalles.getCategoria());
            }

            // Manejo de la Galería de Imágenes en el Update general
            if (productoDetalles.getImagenes() != null) {
                producto.getImagenes().clear();
                productoDetalles.getImagenes().forEach(img -> {
                    img.setProducto(producto);
                    producto.getImagenes().add(img);
                });
            }

            return productRepository.save(producto);
        }).orElseThrow(() -> new RuntimeException("No se encontró el producto con ID: " + id));
    }

    @Override
    public List<Producto> buscarPorNombre(String nombre) {
        return productRepository.findByNombreContainingIgnoreCaseAndActivoTrue(nombre);
    }

    @Override
    public List<Producto> listarPorCategoria(Long categoriaId) {
        return productRepository.findByCategoriaIdAndActivoTrue(categoriaId);
    }

    @Override
    public List<Producto> listarActivos() {
        return productRepository.findByActivoTrue();
    }

    @Override
    public void deleteHard(Long id) { productRepository.deleteById(id); }

    @Override
    public List<Producto> getDestacados() {
        return productRepository.findByDestacadoTrueAndActivoTrue();
    }

    @Override
    public List<Producto> getActivos() {
        return productRepository.findByActivoTrueOrderByFechaCreacionDesc();
    }

    @Override
    public List<Producto> obtenerSimilares(Long id) {
        Producto productoOriginal = productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Producto no encontrado"));

        return productRepository.findTop4ByCategoriaIdAndIdNot(
                productoOriginal.getCategoria().getId(),
                id
        );
    }
}