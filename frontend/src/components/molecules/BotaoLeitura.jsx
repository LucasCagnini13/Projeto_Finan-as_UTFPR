import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { oCores } from "../../theme/cores";

export function BotaoLeitura({ cTitulo, cIcone, aoPressionar, lCarregando, lAtivo }) {
    return (
        <Pressable
            accessibilityRole="button"
            disabled={lCarregando}
            onPress={aoPressionar}
            style={({ pressed }) => [estilos.botao, lAtivo && estilos.ativo, pressed && !lCarregando && estilos.pressionado]}
        >
            <View style={estilos.icone}>
                {lCarregando ? (
                    <ActivityIndicator color={oCores.cPrimaria} />
                ) : (
                    <Ionicons color={oCores.cPrimaria} name={cIcone} size={22} />
                )}
            </View>
            <Text style={estilos.texto}>{cTitulo}</Text>
        </Pressable>
    );
}

const estilos = StyleSheet.create({
    botao: {
        alignItems: "center",
        backgroundColor: oCores.cBranco,
        borderColor: oCores.cBorda,
        borderRadius: 18,
        borderWidth: 1,
        flex: 1,
        justifyContent: "center",
        minHeight: 96,
        paddingHorizontal: 8,
        paddingVertical: 14
    },
    ativo: {
        backgroundColor: oCores.cPrimariaSuave,
        borderColor: oCores.cPrimaria
    },
    pressionado: {
        opacity: 0.85
    },
    icone: {
        alignItems: "center",
        backgroundColor: oCores.cPrimariaSuave,
        borderRadius: 16,
        height: 36,
        justifyContent: "center",
        marginBottom: 8,
        width: 36
    },
    texto: {
        color: oCores.cTexto,
        fontSize: 13,
        fontWeight: "700",
        textAlign: "center"
    }
});
