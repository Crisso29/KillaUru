package pe.killauru.app.soporte

import android.content.Context
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.sqlite.db.SupportSQLiteDatabase
import pe.killauru.app.comun.datos.bd.KillaUruBd
import pe.killauru.app.comun.datos.bd.TriggersValidacion
import pe.killauru.app.deteccion.datos.EventoEntity
import java.util.UUID

/**
 * Room en memoria con los MISMOS disparadores que la base real (`BdModulo`): una transición de estado que la app no
 * permite (p. ej. ENVIANDO → ENVIANDO) falla aquí igual que en el celular.
 */
internal fun bdEnMemoriaConReglas(context: Context): KillaUruBd =
    Room.inMemoryDatabaseBuilder(context, KillaUruBd::class.java)
        .sinHilos()
        .addCallback(object : RoomDatabase.Callback() {
            override fun onCreate(db: SupportSQLiteDatabase) = TriggersValidacion.crear(db)
        })
        .build()

/** UUID fijo a partir de un nombre legible: la base exige 36 caracteres en `eventoId` y `seudonimo`. */
internal fun uuid(nombre: String): String = UUID.nameUUIDFromBytes(nombre.toByteArray()).toString()

/** Un evento PENDING (así nace siempre) detectado en [detectadoMs]; [nombre] y [seudonimo] se vuelven UUID con [uuid]. */
internal fun eventoGuardado(nombre: String, seudonimo: String, detectadoMs: Long) = EventoEntity(
    eventoId = uuid(nombre), detectadoUtc = detectadoMs, lat = -13.16, lon = -74.22, precisionM = 6.0, tipo = 1,
    severidad = 2, confidence = 0.9, modeloVersion = "1.0.0", seudonimo = uuid(seudonimo), estado = 0,
    estadoDesde = detectadoMs,
)
