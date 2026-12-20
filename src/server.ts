// import app from "./app.ts";

// app.listen(5000);

import app from "./app.ts";

const port = Number(process.env.PORT) || 5000;

app.listen(port, () => {
  console.log(`RedPulse server is running on port ${port}`);
});