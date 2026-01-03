const API_PRODUCTOS = "http://localhost:8080/api/productos";
const API_PEDIDOS = "http://localhost:8080/api/pedidos";
const API_CATEGORIAS = "http://localhost:8080/api/categorias";
const API_USUARIOS = "http://localhost:8080/api/usuarios";
const EMAIL_ADMIN = "admin@tienda.com";

let PRODUCTOS_LOCAL = [];
let PEDIDOS_LOCAL = [];
let USUARIOS_LOCAL = [];
let flatpickrInstance;

document.addEventListener("DOMContentLoaded", () => {
    const sesion = localStorage.getItem("usuarioSesion");
    if (!sesion) { window.location.href = "login.html"; return; }

    const usuario = JSON.parse(sesion);
    if ((usuario.rol && usuario.rol.nombre !== 'ROLE_ADMIN') && (usuario.email.toLowerCase() !== EMAIL_ADMIN.toLowerCase())) {
        Swal.fire("Acceso denegado", "No tienes permisos de administrador", "error");
        window.location.href = "index.html";
        return;
    }

    inicializarCalendario();
    cargarPedidosGlobales();
    cargarCategorias();
});

// Helper para notificaciones rápidas
const toast = (msg, icon = 'success') => {
    Swal.fire({
        text: msg, icon: icon, toast: true, position: 'top-end',
        showConfirmButton: false, timer: 2000
    });
};

// --- GESTIÓN DE PEDIDOS ---
function inicializarCalendario() {
    flatpickrInstance = flatpickr("#filtroRangoFecha", {
        mode: "range", dateFormat: "Y-m-d", locale: "es", theme: "dark",
        onChange: function(selectedDates) {
            if (selectedDates.length === 2) filtrarPedidosPorRango(selectedDates[0], selectedDates[1]);
        }
    });
}

function filtrarPedidosPorRango(inicio, fin) {
    inicio.setHours(0, 0, 0, 0);
    fin.setHours(23, 59, 59, 999);
    const filtrados = PEDIDOS_LOCAL.filter(p => {
        const fPedido = new Date(p.fechaPedido);
        return fPedido >= inicio && fPedido <= fin;
    });
    renderizarTablaPedidos(filtrados);
}

function limpiarFiltroPedidos() {
    if(flatpickrInstance) flatpickrInstance.clear();
    renderizarTablaPedidos(PEDIDOS_LOCAL);
}

async function cargarPedidosGlobales() {
    try {
        const resp = await fetch(API_PEDIDOS);
        PEDIDOS_LOCAL = await resp.json();
        renderizarTablaPedidos(PEDIDOS_LOCAL);
    } catch (e) { console.error(e); }
}

function renderizarTablaPedidos(lista) {
    const tabla = document.getElementById("tablaAdminPedidos");
    if(!tabla) return;
    document.getElementById("totalVentasGlobal").innerText = `$${lista.reduce((acc, p) => acc + (p.total || 0), 0).toLocaleString('es-CL', { minimumFractionDigits: 2 })}`;
    document.getElementById("cantidadPedidos").innerText = lista.length;

    tabla.innerHTML = lista.map(p => {
        const fecha = p.fechaPedido ? new Date(p.fechaPedido).toLocaleDateString() : '---';
        const badgeClass = p.estado === 'PAGADO' ? "bg-success" : (p.estado === 'ENVIADO' ? "bg-warning text-dark" : (p.estado === 'CANCELADO' ? "bg-danger" : "bg-info"));
        return `
            <tr class="align-middle">
                <td><span class="fw-bold">#${p.id}</span></td>
                <td>${fecha}</td>
                <td><div class="fw-bold text-info">${p.usuario?.nombre || 'Anónimo'}</div></td>
                <td><span class="text-success fw-bold">$${p.total.toFixed(2)}</span></td>
                <td><span class="badge ${badgeClass}">${p.estado}</span></td>
                <td>
                    <div class="btn-group">
                        <button class="btn btn-sm btn-info text-white" title="Ver Detalle" onclick="verDetallePedido(${p.id})"><i class="bi bi-eye"></i></button>
                        <button class="btn btn-sm btn-outline-success" title="Pagar" onclick="cambiarEstado(${p.id}, 'PAGADO')"><i class="bi bi-cash-coin"></i></button>
                        <button class="btn btn-sm btn-outline-warning" title="Enviar" onclick="cambiarEstado(${p.id}, 'ENVIADO')"><i class="bi bi-truck"></i></button>
                        <button class="btn btn-sm btn-outline-danger" title="Cancelar" onclick="cancelarPedido(${p.id})"><i class="bi bi-x-circle"></i></button>
                        <button class="btn btn-sm btn-danger" title="Eliminar Definitivamente" onclick="eliminarPedidoDefinitivamente(${p.id})">
                            <i class="bi bi-trash-fill"></i>
                        </button>
                    </div>
                </td>
            </tr>`;
    }).join('');
}

async function eliminarPedidoDefinitivamente(id) {
    const res = await Swal.fire({
        title: '¿Eliminar pedido?',
        text: "Esta acción borrará el pedido de la base de datos permanentemente. ¡No se puede deshacer!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí, borrar para siempre',
        cancelButtonText: 'Cancelar'
    });

    if (res.isConfirmed) {
        try {
            const resp = await fetch(`${API_PEDIDOS}/${id}`, { method: 'DELETE' });
            if (resp.ok) {
                toast("Pedido borrado con éxito", "success");
                cargarPedidosGlobales();
            } else {
                Swal.fire("Error", "No se pudo eliminar el pedido.", "error");
            }
        } catch (e) {
            Swal.fire("Error", "Error de conexión", "error");
        }
    }
}

async function descargarReportePDF() {
    try {
        const filas = document.querySelectorAll("#tablaAdminPedidos tr");
        const filtrados = Array.from(filas).map(f => {
            const idTag = f.querySelector("td span.fw-bold");
            if (!idTag) return null;
            const id = idTag.innerText.replace('#','');
            return PEDIDOS_LOCAL.find(p => p.id == id);
        }).filter(p => p !== null);

        const resp = await fetch(`${API_PEDIDOS}/reporte/pdf`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(filtrados)
        });
        const blob = await resp.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `Reporte_TechStore_${new Date().toISOString().slice(0,10)}.pdf`;
        a.click();
        toast("Reporte generado con éxito");
    } catch (e) { Swal.fire("Error", "No se pudo generar el PDF", "error"); }
}

async function cambiarEstado(id, nuevo) {
    await fetch(`${API_PEDIDOS}/${id}/estado?nuevoEstado=${nuevo}`, { method: 'PUT' });
    toast(`Pedido #${id} actualizado a ${nuevo}`);
    cargarPedidosGlobales();
}

async function cancelarPedido(id) {
    const res = await Swal.fire({
        title: '¿Cancelar pedido?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, cancelar'
    });
    if (res.isConfirmed) {
        await fetch(`${API_PEDIDOS}/${id}/estado?nuevoEstado=CANCELADO`, { method: 'PUT' });
        toast("Pedido cancelado", "info");
        cargarPedidosGlobales();
    }
}

async function verDetallePedido(id) {
    const p = await (await fetch(`${API_PEDIDOS}/${id}`)).json();
    document.getElementById("detCliente").innerText = p.usuario?.nombre || "Anónimo";
    document.getElementById("detEmail").innerText = p.usuario?.email || "";
    document.getElementById("detFecha").innerText = new Date(p.fechaPedido).toLocaleString();
    document.getElementById("detTotal").innerText = `$${p.total.toFixed(2)}`;
    const badge = document.getElementById("detEstado");
    badge.innerText = p.estado;
    badge.className = `badge ${p.estado === 'PAGADO' ? 'bg-success' : 'bg-info'}`;
    document.getElementById("cuerpoDetallePedido").innerHTML = p.detalles.map(d => `
        <tr><td>${d.producto?.nombre}</td><td class="text-center">${d.cantidad}</td><td class="text-end">$${d.precioUnitario.toFixed(2)}</td><td class="text-end fw-bold">$${(d.cantidad * d.precioUnitario).toFixed(2)}</td></tr>
    `).join('');
    new bootstrap.Modal(document.getElementById('modalDetallePedido')).show();
}

// --- GESTIÓN PRODUCTOS ---
async function cargarProductosAdmin() {
    const resp = await fetch(API_PRODUCTOS);
    PRODUCTOS_LOCAL = await resp.json();
    renderizarTablaProductos(PRODUCTOS_LOCAL);
}

function renderizarTablaProductos(lista) {
    document.getElementById("tablaAdminProductos").innerHTML = lista.map(p => `
        <tr class="align-middle">
            <td><img src="${p.imagenUrl}" width="45" class="rounded"></td>
            <td>${p.nombre}</td><td class="fw-bold text-success">$${p.precio.toFixed(2)}</td>
            <td><span class="badge ${p.stock < 5 ? 'bg-danger':'bg-secondary'}">${p.stock}</span></td>
            <td>
                <button class="btn btn-sm btn-info text-white" onclick='prepararEditar(${JSON.stringify(p)})'><i class="bi bi-pencil"></i></button>
                <button class="btn btn-sm btn-danger" onclick="eliminarProducto(${p.id})"><i class="bi bi-trash"></i></button>
            </td>
        </tr>`).join('');
}

function filtrarProductos() {
    const txt = document.getElementById("busquedaProducto").value.toLowerCase();
    const cat = document.getElementById("filtroCategoria").value;
    renderizarTablaProductos(PRODUCTOS_LOCAL.filter(p => p.nombre.toLowerCase().includes(txt) && (cat === "todas" || p.categoria?.id == cat)));
}

function prepararCrear() { document.getElementById("formProducto").reset(); document.getElementById("prodId").value = ""; }

function prepararEditar(p) {
    document.getElementById("prodId").value = p.id;
    document.getElementById("prodNombre").value = p.nombre;
    document.getElementById("prodDescripcion").value = p.descripcion;
    document.getElementById("prodPrecio").value = p.precio;
    document.getElementById("prodStock").value = p.stock;
    document.getElementById("prodImagen").value = p.imagenUrl;
    document.getElementById("prodCategoria").value = p.categoria?.id || "";
    new bootstrap.Modal(document.getElementById('modalProducto')).show();
}

document.getElementById("formProducto")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("prodId").value;
    const producto = {
        nombre: document.getElementById("prodNombre").value,
        descripcion: document.getElementById("prodDescripcion").value,
        precio: parseFloat(document.getElementById("prodPrecio").value),
        stock: parseInt(document.getElementById("prodStock").value),
        imagenUrl: document.getElementById("prodImagen").value,
        categoria: { id: parseInt(document.getElementById("prodCategoria").value) }
    };
    const resp = await fetch(id ? `${API_PRODUCTOS}/${id}` : API_PRODUCTOS, {
        method: id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(producto)
    });
    if(resp.ok){
        bootstrap.Modal.getInstance(document.getElementById('modalProducto')).hide();
        toast("Producto guardado");
        cargarProductosAdmin();
    }
});

async function eliminarProducto(id) {
    const res = await Swal.fire({
        title: '¿Eliminar producto?',
        text: "No podrás revertir esto",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        confirmButtonText: 'Sí, eliminar'
    });
    if (res.isConfirmed) {
        await fetch(`${API_PRODUCTOS}/${id}`, { method: 'DELETE' });
        toast("Producto eliminado", "error");
        cargarProductosAdmin();
    }
}

// --- GESTIÓN CATEGORÍAS ---
async function cargarCategorias() {
    const resp = await fetch(API_CATEGORIAS);
    const cats = await resp.json();
    document.getElementById("filtroCategoria").innerHTML = '<option value="todas">Todas</option>' + cats.map(c => `<option value="${c.id}">${c.nombre}</option>`).join('');
    document.getElementById("prodCategoria").innerHTML = '<option value="">Seleccione...</option>' + cats.map(c => `<option value="${c.id}">${c.nombre}</option>`).join('');
}

async function listarCategoriasAdmin() {
    const resp = await fetch(API_CATEGORIAS);
    const cats = await resp.json();
    document.getElementById("tablaAdminCategorias").innerHTML = cats.map(c => `
        <tr><td>#${c.id}</td><td>${c.nombre}</td>
        <td>
            <button class="btn btn-sm btn-info text-white" onclick='prepararEditarCat(${JSON.stringify(c)})'><i class="bi bi-pencil"></i></button>
            <button class="btn btn-sm btn-danger" onclick="eliminarCategoria(${c.id})"><i class="bi bi-trash"></i></button>
        </td></tr>`).join('');
}

function prepararCrearCategoria() { document.getElementById("formCategoria").reset(); document.getElementById("catId").value = ""; }

function prepararEditarCat(c) {
    document.getElementById("catId").value = c.id; document.getElementById("catNombre").value = c.nombre;
    new bootstrap.Modal(document.getElementById('modalCategoria')).show();
}

document.getElementById("formCategoria")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("catId").value;
    await fetch(id ? `${API_CATEGORIAS}/${id}` : API_CATEGORIAS, {
        method: id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: document.getElementById("catNombre").value })
    });
    bootstrap.Modal.getInstance(document.getElementById('modalCategoria')).hide();
    toast("Categoría guardada");
    listarCategoriasAdmin(); cargarCategorias();
});

async function eliminarCategoria(id) {
    const res = await Swal.fire({
        title: '¿Eliminar categoría?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33'
    });
    if (res.isConfirmed) {
        await fetch(`${API_CATEGORIAS}/${id}`, { method: 'DELETE' });
        toast("Categoría eliminada", "error");
        listarCategoriasAdmin();
    }
}

// --- GESTIÓN USUARIOS ---
async function cargarUsuariosAdmin() {
    const resp = await fetch(API_USUARIOS);
    USUARIOS_LOCAL = await resp.json();
    renderizarTablaUsuarios(USUARIOS_LOCAL);
}

function renderizarTablaUsuarios(lista) {
    document.getElementById("tablaAdminUsuarios").innerHTML = lista.map(u => `
        <tr class="align-middle">
            <td>#${u.id}</td>
            <td><div class="fw-bold">${u.nombre}</div></td>
            <td class="text-info">${u.email}</td>
            <td><span class="badge ${u.rol?.nombre === 'ROLE_ADMIN' ? 'bg-danger' : 'bg-primary'}">${u.rol?.nombre || 'USER'}</span></td>
            <td>
                <div class="btn-group">
                    <button class="btn btn-sm btn-outline-info" title="Editar" onclick='prepararEditarUsuario(${JSON.stringify(u)})'>
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-warning fw-bold" title="Historial" onclick="verHistorialUsuario(${u.id}, '${u.nombre}')">
                        <i class="bi bi-eye"></i> Historial
                    </button>
                    <button class="btn btn-sm btn-danger" title="Eliminar" onclick="eliminarUsuario(${u.id})">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </td>
        </tr>`).join('');
}

function filtrarUsuarios() {
    const txt = document.getElementById("busquedaUsuario").value.toLowerCase();
    renderizarTablaUsuarios(USUARIOS_LOCAL.filter(u => u.nombre.toLowerCase().includes(txt) || u.email.toLowerCase().includes(txt)));
}

async function verHistorialUsuario(idUsuario, nombre) {
    const resp = await fetch(API_PEDIDOS);
    const todosLosPedidos = await resp.json();
    const pedidosUsuario = todosLosPedidos.filter(p => p.usuario?.id === idUsuario);

    document.getElementById("nombreUsuarioHistorial").innerText = nombre;
    const cuerpo = document.getElementById("cuerpoHistorialUsuario");

    if(pedidosUsuario.length === 0) {
        cuerpo.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Este usuario no tiene pedidos.</td></tr>';
    } else {
        cuerpo.innerHTML = pedidosUsuario.map(p => `
            <tr>
                <td>#${p.id}</td>
                <td>${new Date(p.fechaPedido).toLocaleDateString()}</td>
                <td class="text-success fw-bold">$${p.total.toFixed(2)}</td>
                <td><span class="badge bg-info">${p.estado}</span></td>
                <td><button class="btn btn-sm btn-outline-info" onclick="cerrarHistorialYVerDetalle(${p.id})">Detalle</button></td>
            </tr>`).join('');
    }
    new bootstrap.Modal(document.getElementById('modalHistorialUsuario')).show();
}

function cerrarHistorialYVerDetalle(idPedido) {
    bootstrap.Modal.getInstance(document.getElementById('modalHistorialUsuario')).hide();
    verDetallePedido(idPedido);
}

function prepararEditarUsuario(u) {
    document.getElementById("editUserId").value = u.id;
    document.getElementById("editUserNombre").value = u.nombre;
    document.getElementById("editUserEmail").value = u.email;
    document.getElementById("editUserTelefono").value = u.telefono || "";
    document.getElementById("editUserRol").value = u.rol?.id || "2";
    new bootstrap.Modal(document.getElementById('modalEditarUsuario')).show();
}

document.getElementById("formEditarUsuario")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("editUserId").value;
    const usuarioActualizado = {
        nombre: document.getElementById("editUserNombre").value,
        email: document.getElementById("editUserEmail").value,
        telefono: document.getElementById("editUserTelefono").value,
        rol: { id: parseInt(document.getElementById("editUserRol").value) }
    };

    const resp = await fetch(`${API_USUARIOS}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(usuarioActualizado)
    });

    if (resp.ok) {
        bootstrap.Modal.getInstance(document.getElementById('modalEditarUsuario')).hide();
        toast("Usuario actualizado");
        cargarUsuariosAdmin();
    } else {
        Swal.fire("Error", "No se pudo actualizar", "error");
    }
});

async function eliminarUsuario(id) {
    const res = await Swal.fire({
        title: '¿Borrar usuario?',
        text: "¡Se eliminarán también todos sus pedidos!",
        icon: 'error',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        confirmButtonText: 'Sí, borrar todo'
    });
    if (res.isConfirmed) {
        try {
            const resp = await fetch(`${API_USUARIOS}/${id}`, { method: 'DELETE' });
            if (resp.ok) {
                toast("Usuario borrado");
                cargarUsuariosAdmin();
            }
        } catch (e) { console.error(e); }
    }
}

// --- NAVEGACIÓN ---
function mostrarSeccion(s) {
    document.querySelectorAll('.seccion').forEach(div => div.classList.remove('activa'));
    document.getElementById(`seccion-${s}`).classList.add('activa');
    if(s==='pedidos') cargarPedidosGlobales();
    if(s==='inventario') cargarProductosAdmin();
    if(s==='categorias') listarCategoriasAdmin();
    if(s==='usuarios') cargarUsuariosAdmin();
}