package ab.tienda_online.services.implementation;

import ab.tienda_online.model.Producto;
import ab.tienda_online.repository.ProductRepository;
import ab.tienda_online.services.interfaces.ProductService;
import org.springframework.stereotype.Service;

import java.util.List;
@Service
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;

    //Inyectamos por constructor(utilizamos buenas practicas)
    public ProductServiceImpl(ProductRepository productRepository){
        this.productRepository = productRepository;
    }

    @Override
    public List<Producto> findAll() {
        return productRepository.findAll();
    }

    @Override
    public Producto findById(Long id) {
        return productRepository.findById(id).orElse(null);
    }

    @Override
    public Producto save(Producto producto) {
        return productRepository.save(producto);
    }

    @Override
    public void delete(Long id) {
        productRepository.deleteById(id);
    }

    @Override
    public Producto update(Long id, Producto productoDetalles) {
        return productRepository.findById(id).map(producto -> {
            producto.setNombre(productoDetalles.getNombre());
            producto.setDescripcion(productoDetalles.getDescripcion());
            producto.setPrecio(productoDetalles.getPrecio());
            producto.setStock(productoDetalles.getStock());
            producto.setImagenUrl(productoDetalles.getImagenUrl());

            // ESTA LÍNEA ES CLAVE: Actualiza la categoría
            if (productoDetalles.getCategoria() != null) {
                producto.setCategoria(productoDetalles.getCategoria());
            }

            return productRepository.save(producto);
        }).orElse(null);
    }
    @Override
    public List<Producto> buscarPorNombre(String nombre) {
        return productRepository.findByNombreContainingIgnoreCase(nombre);
    }

    @Override
    public List<Producto> listarPorCategoria(Long categoriaId) {
        return productRepository.findByCategoriaId(categoriaId);
    }

    @Override
    public List<Producto> listarActivos() {
        return productRepository.findByActivoTrue();
    }
}
