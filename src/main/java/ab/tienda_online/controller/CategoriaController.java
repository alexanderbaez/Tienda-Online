package ab.tienda_online.controller;

import ab.tienda_online.model.Categoria;
import ab.tienda_online.services.interfaces.CategoriaService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;


import java.util.List;

@RestController
@RequestMapping("/api/categorias")
@CrossOrigin(origins = "*")
public class CategoriaController {

    private final CategoriaService categoriaService;

    public CategoriaController(CategoriaService categoriaService) {
        this.categoriaService = categoriaService;
    }

    @GetMapping
    public List<Categoria> getAll(){
        return categoriaService.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Categoria> getById(@PathVariable Long id){
      Categoria categoria = categoriaService.findById(id);
        return categoria!=null
                ?ResponseEntity.ok(categoria)
                : ResponseEntity.notFound().build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<Categoria> update(@PathVariable Long id, @RequestBody Categoria categoria) {
        Categoria actualizado = categoriaService.update(id, categoria);
        return actualizado != null ? ResponseEntity.ok(actualizado) : ResponseEntity.notFound().build();
    }
    @PostMapping
    public Categoria create(@RequestBody Categoria categoria){
        return categoriaService.save(categoria);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        try {
            categoriaService.delete(id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            // Si tiene productos asociados, fallará por integridad referencial
            return ResponseEntity.badRequest().build();
        }
    }


}
