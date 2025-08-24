import React, { useState } from "react";

const LoginForm = () => {
  const [inputs, setInputs] = useState({ name: "", email: "", password: "" });

  const handleChange = (e) => setInputs({ ...inputs, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log("Login Data:", inputs);
    // Add axios POST call here
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-3/4 max-w-sm p-6 bg-white rounded shadow-md space-y-4"
    >
      <h2 className="text-2xl font-bold text-center">Login</h2>
      <input
        name="name"
        placeholder="Enter name"
        value={inputs.name}
        onChange={handleChange}
        className="w-full p-2 border rounded"
        required
      />
      <input
        name="email"
        placeholder="Enter email"
        type="email"
        value={inputs.email}
        onChange={handleChange}
        className="w-full p-2 border rounded"
        required
      />
      <input
        name="password"
        placeholder="Enter password"
        type="password"
        value={inputs.password}
        onChange={handleChange}
        className="w-full p-2 border rounded"
        required
      />
      <div className="text-right text-sm text-blue-500">
        <a href="#">Forgot Password?</a>
      </div>
      <button type="submit" className="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700">
        Log In
      </button>
    </form>
  );
};

export default LoginForm;
