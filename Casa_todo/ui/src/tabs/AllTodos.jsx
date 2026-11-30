import React, { useState } from "react";
import { List, Button, Tag, Empty, Skeleton, message, Modal, Input, DatePicker, Popconfirm } from "antd";
import { CheckOutlined, EditOutlined, DeleteOutlined } from "@ant-design/icons";
import { updateTodo, deleteTodo } from "../api";
import dayjs from "dayjs";

export default function AllTodos(props) {
  var [msgApi, contextHolder] = message.useMessage();

  var [editOpen, setEditOpen] = useState(false);
  var [editTodo, setEditTodo] = useState(null);
  var [editTitle, setEditTitle] = useState("");
  var [editTag, setEditTag] = useState("");
  var [editDueDate, setEditDueDate] = useState(null);
  var [saving, setSaving] = useState(false);

  function openEdit(todo) {
    setEditTodo(todo);
    setEditTitle(todo?.title || "");
    setEditTag(todo?.tag || "");
    setEditDueDate(todo?.due_date ? dayjs(todo.due_date) : null);
    setEditOpen(true);
  }

  function closeEdit() {
    if (saving) return;
    setEditOpen(false);
    setEditTodo(null);
  }

  async function saveEdit() {
    if (!editTodo) return;
    var title = (editTitle || "").trim();
    if (!title) {
      msgApi.error("Title is required");
      return;
    }

    setSaving(true);
    try {
      await updateTodo(editTodo.id, {
        title: title,
        tag: (editTag || "").trim() || null,
        due_date: editDueDate ? dayjs(editDueDate).format("YYYY-MM-DD") : null,
      });
      msgApi.success("Updated");
      setEditOpen(false);
      setEditTodo(null);
      props.onChanged();
    } catch (e) {
      msgApi.error("Failed to update");
    } finally {
      setSaving(false);
    }
  }

  async function markDone(todo) {
    try {
      await updateTodo(todo.id, { is_completed: true });
      msgApi.success("Marked done");
      props.onChanged();
    } catch (e) {
      msgApi.error("Failed to update");
    }
  }

  async function removeTodo(todo) {
    try {
      await deleteTodo(todo.id);
      msgApi.success("Deleted");
      props.onChanged();
    } catch (e) {
      msgApi.error("Failed to delete");
    }
  }

  if (props.loading) {
    return (
      <div>
        {contextHolder}
        <Skeleton active />
        <Skeleton active />
      </div>
    );
  }

  if (!props.todos || props.todos.length === 0) {
    return (
      <div>
        {contextHolder}
        <Empty description="No todos yet" />
      </div>
    );
  }

  return (
    <div>
      {contextHolder}
      <List
        itemLayout="horizontal"
        dataSource={props.todos}
        renderItem={function (item) {
          return (
            <List.Item
              actions={[
                <Button
                  key="done"
                  icon={<CheckOutlined />}
                  onClick={function () { markDone(item); }}
                  disabled={item.is_completed === true}
                />,
                <Button
                  key="edit"
                  icon={<EditOutlined />}
                  onClick={function () { openEdit(item); }}
                />,
                <Popconfirm
                  key="delete"
                  title="Delete this todo?"
                  okText="Delete"
                  cancelText="Cancel"
                  onConfirm={function () { removeTodo(item); }}
                >
                  <Button danger icon={<DeleteOutlined />} />
                </Popconfirm>
              ]}
            >
              <List.Item.Meta
                title={
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <span style={{ textDecoration: item.is_completed ? "line-through" : "none" }}>
                      {item.title}
                    </span>
                    {item.tag ? <Tag>{item.tag}</Tag> : null}
                    {item.is_completed ? <Tag color="green">Done</Tag> : null}
                  </div>
                }
                description={item.due_date ? ("Due: " + dayjs(item.due_date).format("YYYY-MM-DD")) : null}
              />
            </List.Item>
          );
        }}
      />
      <Modal
        title="Edit todo"
        open={editOpen}
        onOk={saveEdit}
        onCancel={closeEdit}
        okText={saving ? "Saving…" : "Save"}
        cancelButtonProps={{ disabled: saving }}
        okButtonProps={{ disabled: saving }}
        destroyOnClose
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <div className="muted" style={{ marginBottom: 6 }}>Title</div>
            <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} placeholder="Task title" />
          </div>

          <div>
            <div className="muted" style={{ marginBottom: 6 }}>Tag</div>
            <Input value={editTag} onChange={(e) => setEditTag(e.target.value)} placeholder="e.g., Chores" />
          </div>

          <div>
            <div className="muted" style={{ marginBottom: 6 }}>Due date</div>
            <DatePicker
              value={editDueDate}
              onChange={(d) => setEditDueDate(d)}
              allowClear
              style={{ width: "100%" }}
              format="YYYY-MM-DD"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}