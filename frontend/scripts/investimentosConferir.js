const { executar } = require("./appConferir");

executar().catch((oErro) => {
    console.error(oErro);
    process.exit(1);
});
