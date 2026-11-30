import React, { useEffect, useState } from "react";
import { Tabs, FloatButton, Drawer, Form, Input, DatePicker, Button, message } from "antd";
import { PlusOutlined, UnorderedListOutlined, CalendarOutlined, ClockCircleOutlined, UserOutlined } from "@ant-design/icons";
import dayjs from "dayjs";

import { createTodo, fetchTodos } from "../api";

import AllTodos from "../tabs/AllTodos";
import TodayGrouped from "../tabs/TodayGrouped";
import Upcoming from "../tabs/Upcoming";
import Profile from "../tabs/Profile";

export default function Home(props) {
  var [tabKey, setTabKey] = useState("all");
  var [todos, setTodos] = useState([]);
  var [loadingTodos, setLoadingTodos] = useState(false);

  var [open, setOpen] = useState(false);
  var [creating, setCreating] = useState(false);
  var [form] = Form.useForm();
  var [msgApi, contextHolder] = message.useMessage();

  async function loadTodos() {
    setLoadingTodos(true);
    try {
      var data = await fetchTodos();
      setTodos(data);
    } catch (e) {
      msgApi.error("Failed to load todos (check token/CORS/backend).");
    } finally {
      setLoadingTodos(false);
    }
  }

  useEffect(function () {
    loadTodos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onCreate(values) {
    var payload = {};
    payload.title = values.title;

    if (values.tag) payload.tag = String(values.tag).trim();

    if (values.due_date) {
      // store as ISO string for backend
      payload.due_date = values.due_date.toISOString();
    }

    setCreating(true);
    try {
      await createTodo(payload);
      msgApi.success("Todo added");
      setOpen(false);
      form.resetFields();
      await loadTodos();
    } catch (e) {
      msgApi.error("Failed to add todo");
    } finally {
      setCreating(false);
    }
  }

  var tabItems = [
    { key: "all", label: <span><UnorderedListOutlined /> All</span> },
    { key: "today", label: <span><CalendarOutlined /> Today</span> },
    { key: "upcoming", label: <span><ClockCircleOutlined /> Upcoming</span> },
    { key: "profile", label: <span><UserOutlined /> Me</span> }
  ];

  function renderTabContent() {
    if (tabKey === "all") return <AllTodos todos={todos} loading={loadingTodos} onChanged={loadTodos} />;
    if (tabKey === "today") return <TodayGrouped todos={todos} today={dayjs()} />;
    if (tabKey === "upcoming") return <Upcoming todos={todos} today={dayjs()} />;
    return <Profile user={props.user} onLogout={props.onLogout} />;
  }

  return (
    <div className="mobile-shell">
      {contextHolder}

      <div className="page">
        {renderTabContent()}
      </div>

      <div className="bottom-tabs">
        <Tabs activeKey={tabKey} onChange={function (k) { setTabKey(k); }} items={tabItems} centered />
      </div>

      <div className="fab">
        <FloatButton icon={<PlusOutlined />} type="primary" onClick={function () { setOpen(true); }} />
      </div>

      <Drawer
        title="Add Todo"
        placement="bottom"
        height={360}
        open={open}
        onClose={function () { setOpen(false); }}
      >
        <Form form={form} layout="vertical" onFinish={onCreate}>
          <Form.Item
            label="Title"
            name="title"
            rules={[
              { required: true, message: "Please enter a title" },
              { max: 180, message: "Max 180 characters" }
            ]}
          >
            <Input placeholder="e.g., Submit assignment" />
          </Form.Item>

          <Form.Item
            label="Tag (one)"
            name="tag"
            rules={[{ max: 50, message: "Max 50 characters" }]}
          >
            <Input placeholder="e.g., college" />
          </Form.Item>

          <Form.Item label="Due date" name="due_date">
            <DatePicker style={{ width: "100%" }} />
          </Form.Item>

          <Button htmlType="submit" type="primary" block loading={creating}>
            Add
          </Button>
        </Form>
      </Drawer>
    </div>
  );
}