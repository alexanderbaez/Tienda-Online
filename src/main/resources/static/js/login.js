document.getElementById("formLogin").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    localStorage.clear(); // Limpiamos rastro anterior para evitar conflictos de ID

    Swal.fire({
        title: 'Verificando credenciales...',
        didOpen: () => { Swal.showLoading() },
        allowOutsideClick: false
    });

    try {
        const resp = await fetch("http://localhost:8080/api/auth/login", {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email, password: password })
        });

        if (resp.ok) {
            const data = await resp.json();

            // --- PROTECCIÓN DE DATOS ---
            // Guardamos el token (probamos ambas opciones comunes de nombres de clave)
            const tokenRecibido = data.token || data.access_token;
            localStorage.setItem("token", tokenRecibido);

            // Guardamos el objeto de sesión con el ID asegurado
            localStorage.setItem("usuarioSesion", JSON.stringify({
                id: data.id,
                email: data.email,
                nombre: data.nombre,
                rol: data.rol
            }));

            console.log("Login exitoso. Usuario ID:", data.id);

            Swal.fire({
                icon: 'success',
                title: `¡Bienvenido ${data.nombre || 'Usuario'}!`,
                text: 'Cargando tu cuenta...',
                showConfirmButton: false,
                timer: 1500
            }).then(() => {
                // Redirección según rol
                const rolNombre = (data.rol && typeof data.rol === 'object') ? data.rol.nombre : data.rol;
                const esAdmin = (rolNombre === 'ROLE_ADMIN' || data.email === 'alexanderbaez146@gmail.com');

                if (esAdmin) {
                    window.location.href = "admin-pedidos.html";
                } else {
                    window.location.href = "index.html";
                }
            });

        } else if (resp.status === 401) {
            Swal.fire({ icon: 'error', title: 'Acceso Denegado', text: 'Email o contraseña incorrectos.' });
        } else {
            Swal.fire({ icon: 'error', title: 'Error', text: 'Error en el servidor.' });
        }
    } catch (error) {
        console.error("Error en login:", error);
        Swal.fire({ icon: 'error', title: 'Sin conexión', text: 'No se pudo conectar con el servidor.' });
    }
});