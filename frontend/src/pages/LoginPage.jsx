import { useState } from "react";
import { Coffee, Lock, User } from "lucide-react";
import api from "../api/client";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader } from "../components/ui/card";
import { Input } from "../components/ui/input";

export default function LoginPage({ onLogin }) {
  const [username, setUsername] = useState("admin@cafe.local");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", {
        username: username.trim(),
        password,
      });
      localStorage.setItem("cafe_token", data.access_token);
      const me = await api.get("/auth/me");
      onLogin(me.data);
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Invalid credentials");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid place-items-center bg-[radial-gradient(circle_at_top_right,#ead8c7,transparent_48%)] bg-[#f6f3ee] p-5">
      <Card className="w-full max-w-[420px]">
        <CardHeader className="space-y-2 pb-4">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-[#4a2917] to-[#8b5636] text-white shadow-sm">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#1e1916]">Cafe POS</h1>
              <p className="text-xs text-[#6c6259]">Sign in to continue to workspace</p>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {error && (
            <div className="mb-4 rounded-[10px] border border-[#f4c7c3] bg-[#fef3f2] px-3.5 py-2.5 text-sm font-medium text-[#b42318]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <label className="block space-y-1.5 text-xs font-semibold text-[#6c6259]">
              <span>Username or Email</span>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#9b9086]" />
                <Input
                  className="pl-9"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin@cafe.local"
                  required
                />
              </div>
            </label>

            <label className="block space-y-1.5 text-xs font-semibold text-[#6c6259]">
              <span>Password</span>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#9b9086]" />
                <Input
                  className="pl-9"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                />
              </div>
            </label>

            <Button type="submit" variant="default" size="lg" disabled={loading} className="w-full mt-2">
              {loading ? "Signing in..." : "Sign In"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
