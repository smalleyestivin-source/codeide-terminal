package com.codeide.terminal;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;

/* Carpeta proyectos/ dentro del almacenamiento privado de la app. Todas las rutas se comprueban
   para que no salgan de esa carpeta (ni con .., ni con enlaces simbólicos). SIN PROBAR en Android. */
@CapacitorPlugin(name = "CodeIDEProyectos")
public class ProyectosPlugin extends Plugin {
    private static final long MAX_FILE = 2L * 1024 * 1024;   // 2 MB por archivo al cargar
    private static final int MAX_ENTRIES = 5000;

    private File base() throws IOException {
        File f = new File(getContext().getFilesDir(), "proyectos");
        if (!f.exists() && !f.mkdirs()) throw new IOException("no se pudo crear proyectos/");
        return f.getCanonicalFile();
    }

    /* Convierte una ruta relativa en un archivo dentro de proyectos/, o falla. */
    private File resolve(String rel) throws IOException {
        if (rel == null) throw new IOException("ruta vacía");
        String r = rel.replace('\\', '/');
        while (r.startsWith("/")) r = r.substring(1);
        for (String part : r.split("/")) if (part.equals("..")) throw new IOException("ruta fuera de proyectos/");
        File b = base();
        File f = r.isEmpty() ? b : new File(b, r).getCanonicalFile();
        String bp = b.getPath();
        if (!f.getPath().equals(bp) && !f.getPath().startsWith(bp + File.separator))
            throw new IOException("ruta fuera de proyectos/");
        return f;
    }

    private String rel(File f) throws IOException {
        String bp = base().getPath();
        return f.getPath().substring(bp.length()).replaceFirst("^[/\\\\]", "").replace('\\', '/');
    }

    @PluginMethod
    public void list(PluginCall call) {
        try {
            List<JSObject> out = new ArrayList<>();
            walk(base(), out);
            JSArray arr = new JSArray();
            for (JSObject o : out) arr.put(o);
            JSObject r = new JSObject();
            r.put("entries", arr);
            call.resolve(r);
        } catch (Exception e) { call.reject("No se pudo listar proyectos/: " + e.getMessage()); }
    }

    private void walk(File dir, List<JSObject> out) throws IOException {
        File[] kids = dir.listFiles();
        if (kids == null) return;
        String bp = base().getPath() + File.separator;
        for (File k : kids) {
            if (out.size() >= MAX_ENTRIES) return;
            File real = k.getCanonicalFile();
            if (!real.getPath().startsWith(bp)) continue;   // enlace hacia fuera: se ignora
            JSObject o = new JSObject();
            o.put("p", rel(real));
            if (real.isDirectory()) { o.put("d", true); out.add(o); walk(real, out); }
            else {
                o.put("d", false);
                if (real.length() <= MAX_FILE) o.put("data", read(real));
                out.add(o);
            }
        }
    }

    private String read(File f) throws IOException {
        try (InputStream in = new FileInputStream(f)) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    @PluginMethod
    public void write(PluginCall call) {
        try {
            File f = resolve(call.getString("p", ""));
            if (f.isDirectory()) throw new IOException("es una carpeta");
            File parent = f.getParentFile();
            if (parent != null && !parent.exists() && !parent.mkdirs()) throw new IOException("no se pudo crear la carpeta");
            try (FileOutputStream out = new FileOutputStream(f)) {
                out.write(call.getString("data", "").getBytes(StandardCharsets.UTF_8));
            }
            call.resolve();
        } catch (Exception e) { call.reject("No se pudo guardar: " + e.getMessage()); }
    }

    @PluginMethod
    public void mkdir(PluginCall call) {
        try {
            File f = resolve(call.getString("p", ""));
            if (!f.exists() && !f.mkdirs()) throw new IOException("no se pudo crear la carpeta");
            call.resolve();
        } catch (Exception e) { call.reject("No se pudo crear la carpeta: " + e.getMessage()); }
    }

    @PluginMethod
    public void remove(PluginCall call) {
        try {
            File f = resolve(call.getString("p", ""));
            if (f.getCanonicalFile().equals(base())) throw new IOException("no se puede borrar proyectos/ entera");
            boolean rec = Boolean.TRUE.equals(call.getBoolean("rec", false));
            String[] kids = f.list();
            if (f.isDirectory() && !rec && kids != null && kids.length > 0) throw new IOException("directorio no vacío");
            deleteRec(f);
            call.resolve();
        } catch (Exception e) { call.reject("No se pudo borrar: " + e.getMessage()); }
    }

    /* Borra sin seguir enlaces simbólicos. */
    private static void deleteRec(File f) {
        if (Files.isSymbolicLink(f.toPath())) { f.delete(); return; }
        if (f.isDirectory()) { File[] kids = f.listFiles(); if (kids != null) for (File k : kids) deleteRec(k); }
        f.delete();
    }
}
