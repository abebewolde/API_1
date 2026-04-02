async function login() {
  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;

  const res = await fetch("http://localhost:3000/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ username, password })
  });

  const text = await res.text();

  if (text === "Login success") {
    document.getElementById("loginPage").style.display = "none";
    document.getElementById("app").style.display = "flex";
  } else {
    document.getElementById("error").innerText = text;
  }
}