// 03_Source/contracts/scripts/demo-flow.js
const main = require("../../scripts/demo-flow.js");

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
