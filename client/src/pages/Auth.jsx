import React, {useState} from "react";
import {Wallet} from "lucide-react";
import {api} from "../api";
import {Form, Field} from "../components/common/Form";

export function Auth({ done }) {
  const [register, setRegister] = useState(false);
  return (
    <div className="auth">
      <section className="auth-art">
        <div className="brand">
          <Wallet /> SplitSync
        </div>
        <h1>
          Good company.
          <br />
          Clear balances.
        </h1>
        <p>Share experiences, not the stress of splitting bills.</p>
        <div className="sample">
          <span>Shared spending</span>
          <strong>All in sync.</strong>
          <div className="decor">
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>
      </section>
      <section className="auth-form">
        <div className="eyebrow">YOUR MONEY, SIMPLIFIED</div>
        <h1>{register ? "Create your account" : "Welcome back"}</h1>
        <p>Manage shared expenses with confidence.</p>
        <Form
          label={register ? "Create account" : "Sign in"}
          onSubmit={async (f) => {
            const r = await api(
              "/auth/" + (register ? "register" : "login"),
              "POST",
              Object.fromEntries(f),
            );
            done(r.data);
          }}
        >
          {register && (
            <Field
              label="Full name"
              name="name"
              required
              maxLength={100}
              autoComplete="name"
            />
          )}
          <Field
            label="Email"
            name="email"
            type="email"
            required
            autoComplete="email"
          />
          <Field
            label="Password"
            name="password"
            type="password"
            minLength={8}
            required
            autoComplete={register ? "new-password" : "current-password"}
          />
        </Form>
        <button className="text" onClick={() => setRegister(!register)}>
          {register
            ? "Already registered? Sign in"
            : "New to SplitSync? Create an account"}
        </button>
      </section>
    </div>
  );
}
