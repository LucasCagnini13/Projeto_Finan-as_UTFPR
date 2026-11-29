import "dotenv/config";
import bcrypt from "bcryptjs";
import { investimentoExemploGarantir } from "../src/models/investimentoModel.js";
import { oPrisma } from "../src/services/PrismaServico.js";

const cEmailProfessor = "professor@email.com";
const cCpfProfessor = "52998224725";
const cSenhaProfessor = "123456";

function dataIsoSomarDias(nDias: number): string {
    const oData = new Date();
    oData.setHours(0, 0, 0, 0);
    oData.setDate(oData.getDate() + nDias);
    const cMes = String(oData.getMonth() + 1).padStart(2, "0");
    const cDia = String(oData.getDate()).padStart(2, "0");
    return `${oData.getFullYear()}-${cMes}-${cDia}`;
}

async function usuarioProfessorGarantir() {
    const oExistente = await oPrisma.usuario.findUnique({ where: { email: cEmailProfessor } });

    if (oExistente) {
        return oExistente;
    }

    const cSenhaHash = await bcrypt.hash(cSenhaProfessor, 10);

    return oPrisma.usuario.create({
        data: {
            nome: "Professor Convidado",
            email: cEmailProfessor,
            cpf: cCpfProfessor,
            senhaHash: cSenhaHash
        }
    });
}

async function carteiraGarantir(nUsuarioId: number) {
    const nTransacoes = await oPrisma.transacao.count({ where: { usuarioId: nUsuarioId } });

    if (nTransacoes > 0) {
        return;
    }

    const oAlimentacao = await oPrisma.categoria.create({
        data: { usuarioId: nUsuarioId, nome: "Alimentação", cor: "#5C5CFF" }
    });
    const oTransporte = await oPrisma.categoria.create({
        data: { usuarioId: nUsuarioId, nome: "Transporte", cor: "#F5A524" }
    });
    const oLazer = await oPrisma.categoria.create({
        data: { usuarioId: nUsuarioId, nome: "Lazer", cor: "#8B7CFF" }
    });

    await oPrisma.pagamento.createMany({
        data: [
            {
                usuarioId: nUsuarioId,
                descricao: "Internet",
                valor: "100.00",
                vencimento: dataIsoSomarDias(3),
                periodicidade: "Mensal",
                lembreteDias: 1,
                pago: false,
                icone: "wifi-outline"
            },
            {
                usuarioId: nUsuarioId,
                descricao: "Academia",
                valor: "80.00",
                vencimento: dataIsoSomarDias(5),
                periodicidade: "Mensal",
                lembreteDias: 2,
                pago: false,
                icone: "fitness-outline"
            },
            {
                usuarioId: nUsuarioId,
                descricao: "Assinatura anual do plano familiar com descrição muito longa para testar o limite da linha",
                valor: "9999999.99",
                vencimento: dataIsoSomarDias(20),
                periodicidade: "Anual",
                lembreteDias: 5,
                pago: false,
                icone: "document-text-outline"
            }
        ]
    });

    const oSalario = await oPrisma.transacao.create({
        data: {
            usuarioId: nUsuarioId,
            descricao: "Salário",
            valor: "5000.00",
            entrada: true,
            data: "2026-10-05",
            local: "Empresa"
        }
    });

    await oPrisma.transacao.createMany({
        data: [
            {
                usuarioId: nUsuarioId,
                categoriaId: oAlimentacao.id,
                descricao: "Mercado",
                valor: "962.50",
                entrada: false,
                data: "2026-10-12",
                local: "Supermercado"
            },
            {
                usuarioId: nUsuarioId,
                categoriaId: oTransporte.id,
                descricao: "Uber",
                valor: "437.50",
                entrada: false,
                data: "2026-10-18",
                local: "Centro"
            },
            {
                usuarioId: nUsuarioId,
                categoriaId: oLazer.id,
                descricao: "Cinema",
                valor: "350.00",
                entrada: false,
                data: "2026-10-21",
                local: "Shopping"
            },
            {
                usuarioId: nUsuarioId,
                categoriaId: oLazer.id,
                descricao: "Compra extraordinária de equipamento profissional com descrição muito longa para testar o limite da linha",
                valor: "9999999.99",
                entrada: false,
                data: "2026-10-22",
                local: "Loja online",
                somenteExibicao: true
            }
        ]
    });

    await oPrisma.renda.create({
        data: {
            usuarioId: nUsuarioId,
            lancamentoId: oSalario.id,
            descricao: "Salário",
            valor: "5000.00",
            recorrente: true
        }
    });
}

async function investimentosGarantir(nUsuarioId: number) {
    await investimentoExemploGarantir(nUsuarioId);
}

async function autorizacaoGarantir(nUsuarioId: number) {
    await oPrisma.autorizacao.upsert({
        where: { usuarioId: nUsuarioId },
        update: {},
        create: {
            usuarioId: nUsuarioId,
            bancoCentral: false,
            b3: false
        }
    });
}

const oProfessor = await usuarioProfessorGarantir();
await carteiraGarantir(oProfessor.id);
await autorizacaoGarantir(oProfessor.id);
await investimentosGarantir(oProfessor.id);
await oPrisma.$disconnect();

console.log("Carteira de demonstração pronta.");
