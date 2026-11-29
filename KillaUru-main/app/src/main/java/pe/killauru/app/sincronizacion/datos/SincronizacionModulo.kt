package pe.killauru.app.sincronizacion.datos

import dagger.Binds
import dagger.Module
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import pe.killauru.app.deteccion.dominio.AvisoEventoNuevo
import pe.killauru.app.sincronizacion.dominio.ApiLotes
import pe.killauru.app.sincronizacion.dominio.ContadorRechazos
import pe.killauru.app.sincronizacion.dominio.EstadoReintentos
import pe.killauru.app.sincronizacion.dominio.PurgadorEventos
import pe.killauru.app.sincronizacion.dominio.ProgramadorSincronizacion
import pe.killauru.app.sincronizacion.dominio.Uniforme
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
internal abstract class SincronizacionModulo {
    @Binds @Singleton abstract fun bindApiLotes(impl: ClienteLotesHttp): ApiLotes
    @Binds @Singleton abstract fun bindPurgadorEventos(impl: PurgadorEventosRoom): PurgadorEventos
    @Binds abstract fun bindContadorRechazos(impl: ContadorRechazosRoom): ContadorRechazos
    @Binds abstract fun bindProgramadorSincronizacion(impl: ProgramadorSync): ProgramadorSincronizacion
    @Binds abstract fun bindEstadoReintentos(impl: EstadoBackoffDataStore): EstadoReintentos
    @Binds abstract fun bindUniforme(impl: UniformeSeguro): Uniforme
    @Binds abstract fun bindAvisoEventoNuevo(impl: ProgramadorSync): AvisoEventoNuevo
}
