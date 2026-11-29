package pe.killauru.app.comun.datos.bd

import android.content.Context
import android.database.sqlite.SQLiteConstraintException
import androidx.sqlite.db.SupportSQLiteDatabase
import androidx.sqlite.db.SupportSQLiteOpenHelper
import androidx.sqlite.db.framework.FrameworkSQLiteOpenHelperFactory
import androidx.test.core.app.ApplicationProvider
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.After
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import pe.killauru.app.comun.datos.di.BdModulo
import pe.killauru.app.soporte.bdEnMemoriaConReglas
import pe.killauru.app.soporte.uuid
import java.io.File
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue

/**
 * T066 · FR-024; SC-008, BD-A1: una actualización de la app no borra lo que el celular guardó. Se arma la base como la
 * dejó la versión 1 de la app, desde su esquema guardado en git (`schemas/…/1.json`, lo mismo que hace
 * `MigrationTestHelper`) más los disparadores de su `onCreate`, con eventos PENDING y ENVIANDO y un recorrido. Luego
 * se abre con el armado real (`BdModulo`): Room aplica `Migraciones.TODAS`, valida el esquema y el código de identidad,
 * y la prueba revisa que no falte nada. Si alguien sube la versión sin `Migration`, o el JSON no es el que exporta
 * Room, esta prueba falla.
 *
 * JVM (Robolectric) en vez de instrumentada: `MigrationTestHelper` de Room 2.8 rechaza las rutas de Windows en
 * Robolectric, y así además corre en cada build.
 */
@RunWith(RobolectricTestRunner::class)
class CadenaMigracionesTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val esquemas = File("schemas/${KillaUruBd::class.java.name}")

    /** La versión que declara `@Database`: la de una base recién creada por la app. */
    private val versionActual = bdEnMemoriaConReglas(context).let { bd -> bd.openHelper.readableDatabase.version.also { bd.close() } }

    @After
    fun borrar() {
        context.deleteDatabase(KillaUruBd.NOMBRE)
    }

    /** Crea `killauru.db` como la dejó la versión [version] de la app: su esquema exportado y sus disparadores. */
    private fun crearComoVersion(version: Int, sembrar: (SupportSQLiteDatabase) -> Unit) {
        val esquema = Json.parseToJsonElement(File(esquemas, "$version.json").readText()).jsonObject.getValue("database").jsonObject
        val llamada = object : SupportSQLiteOpenHelper.Callback(version) {
            override fun onCreate(db: SupportSQLiteDatabase) {
                sentencias(esquema).forEach(db::execSQL)
                TriggersValidacion.crear(db)
            }
            override fun onUpgrade(db: SupportSQLiteDatabase, oldVersion: Int, newVersion: Int) = Unit
        }
        val configuracion = SupportSQLiteOpenHelper.Configuration.builder(context).name(KillaUruBd.NOMBRE).callback(llamada).build()
        FrameworkSQLiteOpenHelperFactory().create(configuracion).use { sembrar(it.writableDatabase) }
    }

    private fun sentencias(esquema: JsonObject): List<String> = esquema.getValue("entities").jsonArray.flatMap { e ->
        val tabla = e.jsonObject.getValue("tableName").jsonPrimitive.content
        val indices = e.jsonObject["indices"]?.jsonArray.orEmpty().map { it.jsonObject.getValue("createSql").jsonPrimitive.content }
        (listOf(e.jsonObject.getValue("createSql").jsonPrimitive.content) + indices).map { it.replace("\${TABLE_NAME}", tabla) }
    } + esquema.getValue("setupQueries").jsonArray.map { it.jsonPrimitive.content }

    private fun sembrar(db: SupportSQLiteDatabase) {
        listOf("pendiente1", "pendiente2", "enviando").forEach { db.execSQL(INSERTAR_EVENTO, evento(it)) }
        db.execSQL("UPDATE evento SET estado = 1, estadoDesde = 2000 WHERE eventoId = ?", arrayOf(uuid("enviando")))
        db.execSQL(
            "INSERT INTO recorrido(inicioUtc, finUtc, kmDesde, kmHasta, kmRecorridos, eventos) VALUES (?,?,?,?,?,?)",
            arrayOf<Any>(1_000L, 3_600_000L, 268.0, 290.5, 22.5, 3),
        )
    }

    private fun evento(nombre: String): Array<Any> =
        arrayOf(uuid(nombre), 1_000L, -13.16, -74.22, 6.0, 1, 3, 0.9, "1.0.0", uuid("conductor"), 0, 1_000L)

    private fun filas(db: SupportSQLiteDatabase, sql: String): List<String> = db.query(sql).use { c ->
        buildList { while (c.moveToNext()) add((0 until c.columnCount).joinToString("|") { c.getString(it) }) }
    }

    /** Disparadores de la app (`trg_…`, los de `TriggersValidacion`). */
    private fun disparadores(db: SupportSQLiteDatabase) =
        filas(db, "SELECT name FROM sqlite_master WHERE type = 'trigger' AND substr(name, 1, 4) = 'trg_' ORDER BY name")

    @Test
    fun `cada version hasta la actual tiene su esquema JSON guardado`() {
        // Act
        val faltan = (1..versionActual).filterNot { File(esquemas, "$it.json").isFile }

        // Assert
        assertEquals(emptyList(), faltan, "falta el esquema de estas versiones en $esquemas")
    }

    @Test
    fun `de la version 1 a la actual se conservan eventos, recorridos y disparadores`() {
        // Arrange
        crearComoVersion(1, ::sembrar)
        val esperados = bdEnMemoriaConReglas(context).let { nueva -> disparadores(nueva.openHelper.readableDatabase).also { nueva.close() } }

        // Act: la versión nueva de la app abre la base del celular.
        val bd = BdModulo.proveerBd(context)

        // Assert: los mismos datos, en el mismo estado; las reglas de la base siguen protegiéndola.
        try {
            val db = bd.openHelper.writableDatabase
            assertEquals(
                listOf("${uuid("enviando")}|1", "${uuid("pendiente1")}|0", "${uuid("pendiente2")}|0").sorted(),
                filas(db, "SELECT eventoId, estado FROM evento ORDER BY eventoId"),
            )
            // printf: el texto de un REAL cambia según el SQLite (Windows «268.0», Linux en CI distinto); así no depende de eso.
            assertEquals(listOf("268.0|290.5|3"), filas(db, "SELECT printf('%.1f|%.1f|%d', kmDesde, kmHasta, eventos) FROM recorrido"))
            val todos = filas(db, "SELECT type || ':' || name FROM sqlite_master WHERE type = 'trigger' ORDER BY name")
            assertEquals(esperados, disparadores(db), "disparadores en la base migrada: $todos")
            assertTrue(esperados.isNotEmpty())
            assertFailsWith<SQLiteConstraintException> { db.execSQL(INSERTAR_EVENTO, evento("nace-enviado").also { it[10] = 1 }) }
        } finally {
            bd.close()
        }
    }

    private companion object {
        const val INSERTAR_EVENTO = "INSERT INTO evento(eventoId, detectadoUtc, lat, lon, precisionM, tipo, severidad, " +
            "confidence, modeloVersion, seudonimo, estado, estadoDesde) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)"
    }
}
