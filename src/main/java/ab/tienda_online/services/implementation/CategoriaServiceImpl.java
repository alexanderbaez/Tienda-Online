package ab.tienda_online.services.implementation;

import ab.tienda_online.model.Categoria;
import ab.tienda_online.model.Producto;
import ab.tienda_online.repository.CategoriaRepository;
import ab.tienda_online.services.interfaces.CategoriaService;
import org.springframework.stereotype.Service;

import java.util.List;
@Service
public class CategoriaServiceImpl implements CategoriaService {

    private final CategoriaRepository categoriaRepository;

    public CategoriaServiceImpl(CategoriaRepository categoriaRepository){
        this.categoriaRepository = categoriaRepository;
    }

    @Override
    public List<Categoria> findAll() {
        return categoriaRepository.findAll();
    }

    @Override
    public Categoria findById(Long id) {
        return categoriaRepository.findById(id).orElse(null);
    }

    @Override
    public Categoria save(Categoria categoria) {
        return categoriaRepository.save(categoria);
    }
    @Override
    public Categoria update(Long id, Categoria categoriaDetalles) {
        Categoria categoria = categoriaRepository.findById(id).orElse(null);
        if (categoria != null) {
            categoria.setNombre(categoriaDetalles.getNombre());
            return categoriaRepository.save(categoria);
        }
        return null;
    }

    @Override
    public void delete(Long id) {
        categoriaRepository.deleteById(id);
    }
}
