import React, { useEffect, useState } from "react";
import { Typography, Card, Tag, Empty, message, Skeleton } from "antd";
import dayjs from "dayjs";
import { fetchTodayTodos } from "../api";

export default function TodayGrouped(props) {
  var [todos, setTodos] = useState([]);
  var [loading, setLoading] = useState(false);
  var [msgApi, contextHolder] = message.useMessage();

  async function loadToday() {
    setLoading(true);
    try {
      var data = await fetchTodayTodos();

      // Defensive: ensure it's an array
      var arr = Array.isArray(data) ? data : [];

      // Extra defensive: keep only items due today (server should already do this)
      var today = dayjs().startOf("day");
      var filtered = [];
      for (var i = 0; i < arr.length; i++) {
        var t = arr[i];
        if (!t || !t.due_date) continue;
        var d = dayjs(t.due_date);
        if (d.isValid() && d.startOf("day").isSame(today)) {
          filtered.push(t);
        }
      }

      setTodos(filtered);
    } catch (e) {
      msgApi.error("Failed to load today's todos");
      setTodos([]);
    } finally {
      setLoading(false);
    }
  }

  // initial load
  useEffect(function () {
    loadToday();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <div>
        {contextHolder}
        <Typography.Title level={4} style={{ marginTop: 0 }}>
          Today
        </Typography.Title>
        <Skeleton active />
        <Skeleton active />
      </div>
    );
  }

  if (todos.length === 0) {
    return (
      <div>
        {contextHolder}
        <Typography.Title level={4} style={{ marginTop: 0 }}>
          Today
        </Typography.Title>
        <Empty description="No todos due today" />
      </div>
    );
  }

  // Group by tag (or "untagged")
  var groups = {};
  for (var j = 0; j < todos.length; j++) {
    var todo = todos[j];
    var key = todo.tag ? todo.tag : "untagged";
    if (!groups[key]) groups[key] = [];
    groups[key].push(todo);
  }

  var keys = Object.keys(groups).sort();

  return (
    <div>
      {contextHolder}

      <Typography.Title level={4} style={{ marginTop: 0 }}>
        Today
      </Typography.Title>

      {keys.map(function (k) {
        var list = groups[k] || [];
        return (
          <Card key={k} style={{ marginBottom: 12, borderRadius: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Typography.Text strong>{k}</Typography.Text>
              <Tag>{list.length}</Tag>
            </div>

            <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
              {list.map(function (item) {
                return (
                  <div key={item.id} style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ textDecoration: item.is_completed ? "line-through" : "none" }}>
                      {item.title}
                    </span>
                    {item.is_completed ? <Tag color="green">Done</Tag> : <Tag color="blue">Active</Tag>}
                  </div>
                );
              })}
            </div>
          </Card>
        );
      })}
    </div>
  );
}