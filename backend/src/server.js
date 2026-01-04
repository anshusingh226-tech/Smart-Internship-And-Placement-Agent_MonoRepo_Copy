const app = require("./app");
const { supabaseAnon } = require("./config/supabaseClient");

const PORT = process.env.PORT || 5000;

(async () => {
  try {
    const { data, error } = await supabaseAnon
      .from("users")
      .select("count")
      .limit(1);

    if (error) {
      console.log("Supabase connection check failed - please verify your credentials");
    } else {
      console.log("Supabase connected successfully");
    }
  } catch (err) {
    console.log("Could not verify Supabase connection");
  }
})();

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
