const API_PRODUCTOS = "http://localhost:8080/api/productos";
const API_PEDIDOS = "http://localhost:8080/api/pedidos";
const API_CATEGORIAS = "http://localhost:8080/api/categorias";
const API_USUARIOS = "http://localhost:8080/api/usuarios";
const EMAIL_ADMIN = "alexanderbaez146@gmail.com";

let PRODUCTOS_LOCAL = [];
let PEDIDOS_LOCAL = [];
let USUARIOS_LOCAL = [];
let flatpickrInstance;

let chartCatInstance = null;
let chartEstInstance = null;

function getAuthHeaders() {
    const token = localStorage.getItem("token");
    return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
    };
}

document.addEventListener("DOMContentLoaded", () => {
    const sesion = localStorage.getItem("usuarioSesion");
    if (!sesion) { window.location.href = "login.html"; return; }

    const usuario = JSON.parse(sesion);
    const rolNombre = (usuario.rol && typeof usuario.rol === 'object') ? usuario.rol.nombre : usuario.rol;
    const esAdmin = (rolNombre === 'ROLE_ADMIN') || (usuario.email.toLowerCase() === EMAIL_ADMIN.toLowerCase());

    if (!esAdmin) {
        Swal.fire("Acceso denegado", "No tienes permisos de administrador", "error");
        window.location.href = "index.html";
        return;
    }

    inicializarCalendario();
    cargarPedidosGlobales();
    cargarCategorias();
    cargarProductosAdmin();
});

const toast = (msg, icon = 'success') => {
    Swal.fire({
        text: msg, icon: icon, toast: true, position: 'top-end',
        showConfirmButton: false, timer: 2000
    });
};

// ==========================================
//   LÓGICA DE GALERÍA DINÁMICA
// ==========================================

function agregarInputGaleria(valor = "") {
    const contenedor = document.getElementById("listaGaleriaInputs");
    const div = document.createElement("div");
    div.className = "input-group mb-2 input-imagen-galeria";
    div.innerHTML = `
        <input type="text" class="form-control form-control-sm url-galeria" 
               placeholder="URL de imagen extra" value="${valor}">
        <button class="btn btn-outline-danger btn-sm" type="button" onclick="this.parentElement.remove()">
            <i class="bi bi-trash"></i>
        </button>
    `;
    contenedor.appendChild(div);
}

function obtenerUrlsGaleriaSimple() {
    const inputs = document.querySelectorAll(".url-galeria");
    return Array.from(inputs)
        .map(input => input.value.trim())
        .filter(val => val !== "");
}

// --- DASHBOARD ---
function actualizarDashboard(lista) {
    const totalVentas = lista.reduce((acc, p) => acc + (p.total || 0), 0);
    const cantidad = lista.length;
    const ticketProm = cantidad > 0 ? (totalVentas / cantidad) : 0;
    const stockCritico = PRODUCTOS_LOCAL.filter(p => p.stock < 5 && p.activo).length;

    document.getElementById("totalVentasGlobal").innerText = `$${totalVentas.toLocaleString('es-CL', { minimumFractionDigits: 2 })}`;
    document.getElementById("cantidadPedidos").innerText = cantidad;
    document.getElementById("ticketPromedio").innerText = `$${ticketProm.toLocaleString('es-CL', { minimumFractionDigits: 2 })}`;
    document.getElementById("stockCriticoCount").innerText = stockCritico;

    const ventasPorCat = {};
    lista.forEach(p => {
        p.detalles?.forEach(d => {
            const catNombre = d.producto?.categoria?.nombre || "Sin Categoría";
            const subtotal = d.precioUnitario * d.cantidad;
            ventasPorCat[catNombre] = (ventasPorCat[catNombre] || 0) + subtotal;
        });
    });
    renderChartCategorias(Object.keys(ventasPorCat), Object.values(ventasPorCat));

    const estadosCount = { 'PENDIENTE': 0, 'PAGADO': 0, 'ENVIADO': 0, 'CANCELADO': 0 };
    lista.forEach(p => { estadosCount[p.estado] = (estadosCount[p.estado] || 0) + 1; });
    renderChartEstados(Object.keys(estadosCount), Object.values(estadosCount));
}

function renderChartCategorias(labels, data) {
    const canvas = document.getElementById('chartCategorias');
    if(!canvas) return;
    const ctx = canvas.getContext('2d');
    if (chartCatInstance) chartCatInstance.destroy();
    chartCatInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: ['#0d6efd', '#6610f2', '#6f42c1', '#d63384', '#fd7e14', '#ffc107'],
                borderWidth: 0
            }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { color: 'white' } } } }
    });
}

function renderChartEstados(labels, data) {
    const canvas = document.getElementById('chartEstados');
    if(!canvas) return;
    const ctx = canvas.getContext('2d');
    if (chartEstInstance) chartEstInstance.destroy();
    chartEstInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Pedidos',
                data: data,
                backgroundColor: ['#0dcaf0', '#198754', '#ffc107', '#dc3545'],
                borderRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { color: 'white' } }, x: { ticks: { color: 'white' } } }
        }
    });
}

// --- PEDIDOS ---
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
    actualizarDashboard(filtrados);
}

function limpiarFiltroPedidos() {
    if(flatpickrInstance) flatpickrInstance.clear();
    renderizarTablaPedidos(PEDIDOS_LOCAL);
    actualizarDashboard(PEDIDOS_LOCAL);
}

async function cargarPedidosGlobales() {
    try {
        const resp = await fetch(API_PEDIDOS, { headers: getAuthHeaders() });
        if (resp.status === 403 || resp.status === 401) throw new Error("No autorizado");
        PEDIDOS_LOCAL = await resp.json();
        renderizarTablaPedidos(PEDIDOS_LOCAL);
        actualizarDashboard(PEDIDOS_LOCAL);
    } catch (e) {
        console.error(e);
        if(e.message === "No autorizado") window.location.href = "login.html";
    }
}

function renderizarTablaPedidos(lista) {
    const tabla = document.getElementById("tablaAdminPedidos");
    if(!tabla) return;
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
        text: "¡No se puede deshacer!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        confirmButtonText: 'Sí, borrar'
    });
    if (res.isConfirmed) {
        const resp = await fetch(`${API_PEDIDOS}/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
        if (resp.ok) { toast("Pedido borrado"); cargarPedidosGlobales(); }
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
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(filtrados)
        });
        const blob = await resp.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `Reporte_TechStore_${new Date().toISOString().slice(0,10)}.pdf`;
        a.click();
        toast("Reporte generado");
    } catch (e) { Swal.fire("Error", "No se pudo generar el PDF", "error"); }
}

async function cambiarEstado(id, nuevo) {
    await fetch(`${API_PEDIDOS}/${id}/estado?nuevoEstado=${nuevo}`, { method: 'PUT', headers: getAuthHeaders() });
    toast(`Pedido #${id} actualizado`);
    cargarPedidosGlobales();
}

async function cancelarPedido(id) {
    const res = await Swal.fire({ title: '¿Cancelar pedido?', icon: 'warning', showCancelButton: true });
    if (res.isConfirmed) {
        await fetch(`${API_PEDIDOS}/${id}/estado?nuevoEstado=CANCELADO`, { method: 'PUT', headers: getAuthHeaders() });
        toast("Pedido cancelado", "info");
        cargarPedidosGlobales();
    }
}

async function verDetallePedido(id) {
    const resp = await fetch(`${API_PEDIDOS}/${id}`, { headers: getAuthHeaders() });
    const p = await resp.json();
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

// --- PRODUCTOS ---

async function toggleDestacado(id, estadoActual) {
    try {
        const producto = PRODUCTOS_LOCAL.find(p => p.id === id);
        if (!producto) return;
        producto.destacado = !estadoActual;
        const resp = await fetch(`${API_PRODUCTOS}/${id}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(producto)
        });
        if (resp.ok) {
            toast(producto.destacado ? "Producto añadido a Destacados" : "Producto quitado de Destacados");
            cargarProductosAdmin();
        }
    } catch (e) {
        console.error("Error al cambiar estado destacado:", e);
    }
}

async function cargarProductosAdmin() {
    const resp = await fetch(API_PRODUCTOS, { headers: getAuthHeaders() });
    PRODUCTOS_LOCAL = await resp.json();
    renderizarTablaProductos(PRODUCTOS_LOCAL);
}

function renderizarTablaProductos(lista) {
    const tabla = document.getElementById("tablaAdminProductos");
    if(!tabla) return;
    tabla.innerHTML = lista.map(p => {
        const rowClass = p.activo ? "" : "opacity-50 bg-light";
        const statusBadge = p.activo ?
            '<span class="badge bg-success" style="font-size:0.6rem">ACTIVO</span>' :
            '<span class="badge bg-secondary" style="font-size:0.6rem">INACTIVO</span>';

        const starClass = p.destacado ? 'bi-star-fill text-warning' : 'bi-star text-muted';
        const starBtn = `<button class="btn btn-link p-0 border-0 ms-1" title="Cambiar Destacado" onclick="toggleDestacado(${p.id}, ${p.destacado})">
                            <i class="bi ${starClass}"></i>
                         </button>`;

        return `
        <tr class="align-middle ${rowClass}">
            <td><img src="${p.imagenUrl}" width="45" height="45" style="object-fit:cover" class="rounded shadow-sm" onerror="this.src='https://placehold.co/50?text=Error'"></td>
            <td>
                <div class="fw-bold">${p.nombre} ${starBtn}</div>
                ${statusBadge}
            </td>
            <td class="fw-bold text-success">$${p.precio.toFixed(2)}</td>
            <td><span class="badge ${p.stock < 5 ? 'bg-danger':'bg-secondary'}">${p.stock}</span></td>
            <td>
                <div class="btn-group">
                    <button class="btn btn-sm btn-info text-white" title="Editar" onclick='prepararEditar(${JSON.stringify(p)})'>
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm ${p.activo ? 'btn-outline-warning' : 'btn-outline-success'}" 
                            title="${p.activo ? 'Desactivar' : 'Activar'}" 
                            onclick="eliminarProducto(${p.id})">
                        <i class="bi ${p.activo ? 'bi-eye-slash' : 'bi-eye'}"></i>
                    </button>
                    ${!p.activo ? `
                    <button class="btn btn-sm btn-danger" title="Borrar Físicamente" onclick="borrarFisicamente(${p.id})">
                        <i class="bi bi-trash"></i>
                    </button>` : ''}
                </div>
            </td>
        </tr>`;
    }).join('');
}

async function eliminarProducto(id) {
    const producto = PRODUCTOS_LOCAL.find(p => p.id === id);
    const accion = producto.activo ? "desactivar" : "activar";

    const res = await Swal.fire({
        title: `¿${accion.charAt(0).toUpperCase() + accion.slice(1)} producto?`,
        text: producto.activo ? "El producto dejará de ser visible en la tienda." : "El producto volverá a estar disponible para la compra.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: `Sí, ${accion}`
    });

    if (res.isConfirmed) {
        const resp = await fetch(`${API_PRODUCTOS}/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });

        if (resp.ok) {
            toast(`Producto ${producto.activo ? 'desactivado' : 'activado'}`);
            cargarProductosAdmin();
        }
    }
}

async function borrarFisicamente(id) {
    const res = await Swal.fire({
        title: '¿Eliminar permanentemente?',
        text: "Se borrará de la base de datos definitivamente. Esta acción no se puede deshacer.",
        icon: 'error',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        confirmButtonText: 'Sí, eliminar de verdad'
    });

    if (res.isConfirmed) {
        const resp = await fetch(`${API_PRODUCTOS}/${id}/definitivo`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });

        if (resp.ok) {
            toast("Producto eliminado de la base de datos");
            cargarProductosAdmin();
        } else {
            Swal.fire("Error", "No se pudo eliminar. Puede que el producto esté asociado a un pedido.", "error");
        }
    }
}

function filtrarProductos() {
    const txt = document.getElementById("busquedaProducto").value.toLowerCase();
    const cat = document.getElementById("filtroCategoria").value;
    renderizarTablaProductos(PRODUCTOS_LOCAL.filter(p => p.nombre.toLowerCase().includes(txt) && (cat === "todas" || p.categoria?.id == cat)));
}

// FUNCIONES DE MODAL DE PRODUCTOS CON GALERÍA
function prepararCrear() {
    document.getElementById("tituloModal").innerText = "Nuevo Producto";
    document.getElementById("formProducto").reset();
    document.getElementById("prodId").value = "";
    document.getElementById("listaGaleriaInputs").innerHTML = ""; // Limpiar inputs de galería
}

function prepararEditar(p) {
    document.getElementById("tituloModal").innerText = "Editar Producto";
    document.getElementById("prodId").value = p.id;
    document.getElementById("prodNombre").value = p.nombre;
    document.getElementById("prodDescripcion").value = p.descripcion || "";
    document.getElementById("prodPrecio").value = p.precio;
    document.getElementById("prodStock").value = p.stock;
    document.getElementById("prodImagen").value = p.imagenUrl || "";
    document.getElementById("prodCategoria").value = p.categoria?.id || "";

    // CARGAR GALERÍA EXISTENTE
    const contenedorGaleria = document.getElementById("listaGaleriaInputs");
    contenedorGaleria.innerHTML = "";
    if (p.imagenes && p.imagenes.length > 0) {
        p.imagenes.forEach(img => agregarInputGaleria(img.url));
    }

    new bootstrap.Modal(document.getElementById('modalProducto')).show();
}

document.getElementById("formProducto")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("prodId").value;
    const productoExistente = id ? PRODUCTOS_LOCAL.find(p => p.id == id) : null;

    // RECOLECTAR URLS DE LA GALERÍA (Simples strings)
    const urlsParaGaleria = obtenerUrlsGaleriaSimple();

    const productoBody = {
        nombre: document.getElementById("prodNombre").value,
        descripcion: document.getElementById("prodDescripcion").value,
        precio: parseFloat(document.getElementById("prodPrecio").value),
        stock: parseInt(document.getElementById("prodStock").value),
        imagenUrl: document.getElementById("prodImagen").value,
        categoria: { id: parseInt(document.getElementById("prodCategoria").value) },
        activo: productoExistente ? productoExistente.activo : true,
        destacado: productoExistente ? productoExistente.destacado : false
    };

    try {
        const resp = await fetch(id ? `${API_PRODUCTOS}/${id}` : API_PRODUCTOS, {
            method: id ? 'PUT' : 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(productoBody)
        });

        if(resp.ok){
            const productoGuardado = await resp.json();

            // ACTUALIZAR GALERÍA MEDIANTE EL ENDPOINT ESPECÍFICO
            await fetch(`${API_PRODUCTOS}/${productoGuardado.id}/galeria`, {
                method: 'PUT',
                headers: getAuthHeaders(),
                body: JSON.stringify(urlsParaGaleria)
            });

            bootstrap.Modal.getInstance(document.getElementById('modalProducto')).hide();
            toast("Producto y Galería guardados con éxito");
            cargarProductosAdmin();
        }
    } catch (err) {
        console.error("Error al guardar:", err);
        Swal.fire("Error", "Ocurrió un problema al guardar el producto", "error");
    }
});

// --- CATEGORÍAS ---
async function cargarCategorias() {
    const resp = await fetch(API_CATEGORIAS, { headers: getAuthHeaders() });
    const cats = await resp.json();
    document.getElementById("filtroCategoria").innerHTML = '<option value="todas">Todas las categorías</option>' + cats.map(c => `<option value="${c.id}">${c.nombre}</option>`).join('');
    document.getElementById("prodCategoria").innerHTML = '<option value="">Seleccione...</option>' + cats.map(c => `<option value="${c.id}">${c.nombre}</option>`).join('');
}

async function listarCategoriasAdmin() {
    const resp = await fetch(API_CATEGORIAS, { headers: getAuthHeaders() });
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
        method: id ? 'PUT' : 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ nombre: document.getElementById("catNombre").value })
    });
    bootstrap.Modal.getInstance(document.getElementById('modalCategoria')).hide();
    toast("Categoría guardada");
    listarCategoriasAdmin(); cargarCategorias();
});

async function eliminarCategoria(id) {
    const res = await Swal.fire({ title: '¿Eliminar categoría?', icon: 'warning', showCancelButton: true });
    if (res.isConfirmed) {
        const resp = await fetch(`${API_CATEGORIAS}/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
        if(resp.ok) {
            toast("Categoría eliminada", "info");
            listarCategoriasAdmin();
            cargarCategorias();
        } else {
            Swal.fire("Error", "No se puede eliminar una categoría con productos asociados", "error");
        }
    }
}

// --- USUARIOS ---
async function cargarUsuariosAdmin() {
    const resp = await fetch(API_USUARIOS, { headers: getAuthHeaders() });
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
                    <button class="btn btn-sm btn-outline-info" onclick='prepararEditarUsuario(${JSON.stringify(u)})'><i class="bi bi-pencil"></i></button>
                    <button class="btn btn-sm btn-danger" onclick="eliminarUsuario(${u.id})"><i class="bi bi-trash"></i></button>
                </div>
            </td>
        </tr>`).join('');
}

function filtrarUsuarios() {
    const txt = document.getElementById("busquedaUsuario").value.toLowerCase();
    renderizarTablaUsuarios(USUARIOS_LOCAL.filter(u => u.nombre.toLowerCase().includes(txt) || u.email.toLowerCase().includes(txt)));
}

function prepararEditarUsuario(u) {
    document.getElementById("editUserId").value = u.id;
    document.getElementById("editUserNombre").value = u.nombre;
    document.getElementById("editUserEmail").value = u.email;
    document.getElementById("editUserRol").value = u.rol?.id || "2";
    new bootstrap.Modal(document.getElementById('modalEditarUsuario')).show();
}

document.getElementById("formEditarUsuario")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("editUserId").value;
    const usuarioActualizado = {
        nombre: document.getElementById("editUserNombre").value,
        email: document.getElementById("editUserEmail").value,
        rol: { id: parseInt(document.getElementById("editUserRol").value) }
    };
    const resp = await fetch(`${API_USUARIOS}/${id}`, { method: 'PUT', headers: getAuthHeaders(), body: JSON.stringify(usuarioActualizado) });
    if (resp.ok) { bootstrap.Modal.getInstance(document.getElementById('modalEditarUsuario')).hide(); toast("Usuario actualizado"); cargarUsuariosAdmin(); }
});

async function eliminarUsuario(id) {
    const res = await Swal.fire({ title: '¿Borrar usuario?', text: "Esta acción es definitiva.", icon: 'error', showCancelButton: true });
    if (res.isConfirmed) {
        await fetch(`${API_USUARIOS}/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
        toast("Usuario borrado");
        cargarUsuariosAdmin();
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

function limpiarFiltros() {
    document.getElementById("busquedaProducto").value = "";
    document.getElementById("filtroCategoria").value = "todas";
    renderizarTablaProductos(PRODUCTOS_LOCAL);
}