<div align="center">

![Crafters](./Crafters_Logo.png)

# ![](https://gcdnb.pbrd.co/images/QfNRO9n58uQI.png)

</div>

# Crafters Modpack (1.20.1)

Una experiencia de Minecraft Vanilla mejorada con mods cuidadosamente seleccionados para equilibrar exploración, construcción, combate y rendimiento.

## 🌟 Contenido Principal

*   **Biomas y Mundo**: Nuevos biomas impresionantes con *Biomes O' Plenty*, *Ecologies* y *Galosphere*.
*   **Vida**: *Alex's Mobs*, *Aquamirae* y más criaturas para poblar tu mundo.
*   **Equipamiento**: Armaduras inmersivas y herramientas expandidas.
*   **Estructuras**: Mazmorras y estructuras re-imaginadas para recompensar la exploración.
*   **Tecnología y Decoración**: *Create*, *Furniture* y almacenamiento mejorado.
*   **Rendimiento**: Optimizado con mods de mejora de FPS y correcciones de lag.
*   **Gráficos**: Incluye Shaders y Resource Packs pre-configurados para una inmersión total (Glowing Ores, Minimapas, Dark Mode).

## Arquitectura del pack

- Minecraft queda fijado en **1.20.1 con Forge 47.4.10** en `.minecraft/pack.toml`.
- `.minecraft/index.toml` y los manifiestos `.pw.toml` fijan las versiones exactas que recibe el jugador.
- Packwiz no actualiza los mods por su cuenta en cada inicio. Las actualizaciones se revisan y fijan en el repositorio antes de publicarse.
- Los mods con URL directa y sin proveedor de actualización se mantienen manualmente; no se eliminan por no aparecer en una consulta automática.
- SKLauncher es el launcher del jugador. Packwiz prepara la instancia aislada; no hace falta instalar la aplicación de CurseForge.
- Los scripts usan la rama `2027` para descargar el pack. Se puede seleccionar otra rama definiendo `CRAFTERS_PACK_BRANCH` antes de ejecutarlos.

## Instalación y uso

Este modpack cuenta con un instalador automático que gestiona todo por ti.

### Requisitos Previos
*   Instalar SKlauncher desde su [sitio oficial](https://skmedix.pl/downloads). No se distribuye el ejecutable del launcher con este repositorio.
*   En Linux, usar Java 17 o superior para el JAR portable oficial.

### Pasos
1.  **Descarga** este repositorio (o el archivo `.zip` de la última release).
2.  Descomprime el archivo si lo descargaste como ZIP.
3.  Entra en la carpeta `Launcher`.
4.  Ejecuta `Crafters-Update.bat` en Windows o `install.sh` en Linux.

> **¿Qué hace el script?**
> *   Crea una instancia aislada en `%APPDATA%\.minecraft-1.20.1-crafters` (no toca tu `.minecraft` original).
> *   Sincroniza las versiones fijadas del pack usando Packwiz.
> *   Aplica configuraciones y recursos nuevos sin borrar los archivos existentes del jugador.
> *   Inicia el launcher con la configuración correcta.

5.  Una vez abierto **SKlauncher**:
    *   Inicia sesión (Cuenta Mojang/Microsoft o Modo Offline).
    *   Verifica que el perfil o instancia seleccione la carpeta correcta (generalmente automático).
    *   ¡Dale a Jugar!

## ⚠️ Notas Importantes

*   **Actualizaciones**: los jugadores ejecutan el script de actualización antes de iniciar el juego. Las versiones de mods no cambian automáticamente en cada inicio; los mantenedores revisan y fijan las actualizaciones en Packwiz.
*   **Configuraciones**: `config_overrides.zip` contiene valores iniciales para `config/`, resource packs y shaders. El sincronizador agrega archivos faltantes y conserva los archivos existentes del jugador. `options.txt` sigue siendo una decisión explícita.

### Actualizar el catálogo como mantenedor

Desde `.minecraft`, revisa las actualizaciones disponibles con Packwiz y examina el diff antes de publicarlo:

```text
packwiz update --all
packwiz refresh
```

Después ejecuta `BUILD_DEV.bat` para refrescar el índice, mantener las URL de mods privados y regenerar `config_overrides.zip`. El constructor ya no borra todos los manifiestos `.pw.toml`; los mods sin proveedor de actualización permanecen fijados hasta que se actualicen manualmente.
*   **Rendimiento**: Se recomienda asignar al menos **4GB - 6GB de RAM** en la configuración del launcher para una experiencia fluida.

---

<div align="center">

![](https://gcdnb.pbrd.co/images/HzUYnNUvrXcK.png)

</div>
