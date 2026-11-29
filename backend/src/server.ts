import "dotenv/config";
import { aplicacaoCriar } from "./app.js";

const nPorta = Number(process.env.PORT || 3000);
const oAplicacao = aplicacaoCriar();

oAplicacao.listen(nPorta, () => {
    console.log(`API ouvindo na porta ${nPorta}`);
});

