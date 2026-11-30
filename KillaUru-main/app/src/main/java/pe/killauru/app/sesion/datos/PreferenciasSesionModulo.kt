package pe.killauru.app.sesion.datos

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.preferencesDataStore
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import javax.inject.Named
import javax.inject.Singleton
import org.json.JSONObject
import pe.killauru.app.comun.datos.almacen.CifradorKeystore
import pe.killauru.app.comun.datos.almacen.SerializadorCifrado
import pe.killauru.app.sesion.dominio.RepositorioPreferencias
import pe.killauru.app.sesion.dominio.TextosLegales
import pe.killauru.app.sesion.dominio.casos.AceptarVersionesUseCase
import pe.killauru.app.sesion.dominio.casos.RevisarVersionesLegalesUseCase

private val Context.sesionStore by preferencesDataStore("sesion")

@Module
@InstallIn(SingletonComponent::class)
internal object PreferenciasSesionModulo {
    @Provides @Singleton @Named("sesion")
    fun sesion(@ApplicationContext ctx: Context): DataStore<Preferences> = ctx.sesionStore

    @Provides @Singleton
    fun cifrador() = SerializadorCifrado(CifradorKeystore())

    @Provides
    fun aceptar(prefs: RepositorioPreferencias, ahora: () -> Long) = AceptarVersionesUseCase(prefs, ahora)

    /** FR-001, FR-007: los textos legales del APK, para el primer uso y para releerlos desde Ajustes. */
    @Provides
    fun textosLegales(@ApplicationContext ctx: Context): TextosLegales {
        val legal = ctx.assets.open("legal/textos.json").bufferedReader().use { JSONObject(it.readText()) }
        val terminos = legal.getJSONObject("terminos")
        val politica = legal.getJSONObject("politica")
        return TextosLegales(terminos.getString("version"), politica.getString("version"),
            terminos.getString("texto"), politica.getString("texto"))
    }

    @Provides
    fun revisar(prefs: RepositorioPreferencias, textos: TextosLegales) = RevisarVersionesLegalesUseCase(prefs,
        textos.terminosVersion, textos.politicaVersion, textos.terminosTexto, textos.politicaTexto)
}
