import React, { useEffect, useState } from "react";
import { Card, Typography, Button, Checkbox, message, Skeleton } from "antd";
import { updatePersonalization } from "../api";

export default function Profile(props) {
  var u = props.user || {};
  var [optIn, setOptIn] = useState(!!u.personalization_opt_in);
  var [saving, setSaving] = useState(false);
  var [msgApi, contextHolder] = message.useMessage();

  // Keep checkbox in sync if parent updates user
  useEffect(
    function () {
      setOptIn(!!(props.user && props.user.personalization_opt_in));
    },
    [props.user && props.user.personalization_opt_in]
  );

  async function onToggle(e) {
    var next = !!(e && e.target ? e.target.checked : false);

    // optimistic UI
    setOptIn(next);
    setSaving(true);

    try {
      var updatedUser = await updatePersonalization(next);
      msgApi.success(next ? "Personalization enabled" : "Personalization disabled");

      // If parent wants the latest user object, let it update its state
      if (typeof props.onUserUpdated === "function") {
        props.onUserUpdated(updatedUser);
      }
      if (typeof props.onRefreshMe === "function") {
        props.onRefreshMe();
      }
    } catch (err) {
      // rollback
      setOptIn(!next);
      msgApi.error("Failed to update personalization preference");
    } finally {
      setSaving(false);
    }
  }

  var showLoading = !props.user;

  return (
    <div>
      {contextHolder}
      <Typography.Title level={4} style={{ marginTop: 0 }}>
        Profile
      </Typography.Title>

      <Card style={{ borderRadius: 16 }}>
        {showLoading ? (
          <div>
            <Skeleton active />
            <Skeleton active />
          </div>
        ) : (
          <div>
            <Typography.Paragraph style={{ marginBottom: 8 }}>
              <strong>Name:</strong> {u.name || "-"}
            </Typography.Paragraph>
            <Typography.Paragraph style={{ marginBottom: 8 }}>
              <strong>Email:</strong> {u.email || "-"}
            </Typography.Paragraph>

            <div style={{ marginTop: 12 }}>
              <Typography.Text strong>GDPR</Typography.Text>
              <div style={{ marginTop: 8 }}>
                <Checkbox checked={optIn} onChange={onToggle} disabled={saving}>
                  I agree to share my data for personalization (opt-in)
                </Checkbox>
              </div>
              <Typography.Paragraph type="secondary" style={{ marginTop: 8, marginBottom: 0 }}>
                You can change this anytime. Turning it off stops future sharing and records your opt-out time.
              </Typography.Paragraph>
            </div>
            <div style={{ marginTop: 16 }}>
              <Button danger block onClick={props.onLogout} disabled={saving}>
                Logout
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}