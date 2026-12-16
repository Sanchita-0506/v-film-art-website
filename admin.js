const SUPABASE_URL = "https://jvoqbimdpjngokkrrsim.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_IQVy7Kd-kmcVDcVaP79mQw_KcjdATdV";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

// Login page functionality
const loginForm = document.getElementById("admin-login-form");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("admin-email").value.trim();
        const password = document.getElementById("admin-password").value;
        const message = document.getElementById("login-message");

        message.textContent = "Checking login...";

        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email,
                password
            });

        if (error) {
            message.textContent = error.message;
            return;
        }

        const { data: admin, error: adminError } =
            await supabaseClient
                .from("admin_users")
                .select("user_id")
                .eq("user_id", data.user.id)
                .maybeSingle();

        if (adminError || !admin) {
            await supabaseClient.auth.signOut();
            message.textContent = "Access denied.";
            return;
        }

        window.location.href = "admin-dashboard.html";
    });
}