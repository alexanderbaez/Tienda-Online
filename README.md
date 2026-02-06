🚀 TechStore - E-Commerce Enterprise Pro
TechStore es una plataforma de comercio electrónico de alto rendimiento desarrollada con un ecosistema robusto basado en Java 21 y Spring Boot 3. El proyecto implementa estándares de seguridad bancaria, gestión de inventario inteligente y analítica de datos en tiempo real.

🛠️ Stack Tecnológico
Backend (El Corazón)
Lenguaje: Java 21 (LTS).

Framework: Spring Boot 3.x.

Seguridad: Spring Security 6 con Cifrado RSA y Tokens JWT (Stateless).

Persistencia: Spring Data JPA con Hibernate.

Base de Datos: MySQL / PostgreSQL.

Servicios: Java Mail Sender para activación de cuentas y recuperación de contraseñas.

Frontend (La Experiencia)
Arquitectura: Single Page Application (SPA) dinámica con JavaScript Vanilla.

Diseño: Bootstrap 5 con personalización CSS3 avanzada.

Componentes: Chart.js (Analítica), Flatpickr (Filtros), SweetAlert2 (UX).

🔑 Características Principales
🛡️ Seguridad y Autenticación
Autenticación Asimétrica: Implementación de firmas digitales RSA para la validación de tokens JWT.

RBAC (Role-Based Access Control): Diferenciación estricta entre ROLE_USER y ROLE_ADMIN.

Flujo de Registro Seguro: Activación de cuenta vía email y hashing de contraseñas con BCrypt.

📦 Gestión de Negocio
Panel Administrativo (ERP): Dashboard con visualización de ventas, ticket promedio y gestión de stock crítico.

Inventario Avanzado: CRUD de productos con soporte para galerías de imágenes dinámicas y estados de visibilidad.

Sistema de Pedidos: Flujo completo desde el carrito de compras hasta la generación de reportes en PDF.

📊 Analítica e Informes
Gráficos Dinámicos: Visualización de tendencias de ventas y distribución de categorías.

Reporting: Generación asíncrona de documentos PDF para auditoría de ventas.

🏗️ Arquitectura del Sistema
El proyecto sigue un patrón de diseño Multicapa, garantizando escalabilidad y fácil mantenimiento:

Capa de Controladores (REST API): Endpoints optimizados y documentados.

Capa de Servicio: Lógica de negocio desacoplada y transaccional.

Capa de Acceso a Datos (DAO): Repositorios eficientes mediante JpaRepository.

Capa de Seguridad: Filtros personalizados para la interceptación y validación de cabeceras Bearer.
