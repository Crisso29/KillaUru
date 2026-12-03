package pe.killauru.app.comun.ui

import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.junit4.ComposeContentTestRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextStyle

/** Estilo con el que se dibujó un texto en pantalla: para probar la letra de Cabina sin mirar píxeles. */
internal fun ComposeContentTestRule.estiloDe(texto: String): TextStyle {
    val resultados = mutableListOf<TextLayoutResult>()
    onNodeWithText(texto, useUnmergedTree = true).fetchSemanticsNode()
        .config[SemanticsActions.GetTextLayoutResult].action?.invoke(resultados)
    return resultados.first().layoutInput.style
}
