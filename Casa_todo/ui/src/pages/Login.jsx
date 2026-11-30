import React, { useState } from "react";
import { Card, Typography, message } from "antd";
import { GoogleLogin } from "@react-oauth/google";
import { loginWithGoogleIdToken } from "../api";

export default function Login(props) {
  var [busy, setBusy] = useState(false);
  var [msgApi, contextHolder] = message.useMessage();

  async function onSuccess(res) {
    if (!res || !res.credential) {
      msgApi.error("Google login did not return a token.");
      return;
    }

    setBusy(true);
    try {
      var data = await loginWithGoogleIdToken(res.credential);
      props.onAuthed(data.user);
    } catch (e) {
      msgApi.error("Login failed. Check backend running + GOOGLE_CLIENT_ID.");
    } finally {
      setBusy(false);
    }
  }

  function onError() {
    msgApi.error("Google login error.");
  }

  return (
    <div
      className="mobile-shell"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16
      }}
    >
      {contextHolder}

      <Card style={{ width: "100%", borderRadius: 16 }}>
        <Typography.Title level={3} style={{ marginTop: 0 }}>
          Todo
        </Typography.Title>

        <Typography.Paragraph style={{ marginBottom: 16 }}>
          Sign in with Google to continue.
        </Typography.Paragraph>

        <div style={{ display: "flex", justifyContent: "center" }}>
          <GoogleLogin onSuccess={onSuccess} onError={onError} />
        </div>

        {busy ? (
          <Typography.Paragraph style={{ marginTop: 12, textAlign: "center" }}>
            Signing you in...
          </Typography.Paragraph>
        ) : null}
      </Card>
    </div>
  );
}