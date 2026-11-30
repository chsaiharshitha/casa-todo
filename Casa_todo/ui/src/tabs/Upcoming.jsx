import React, { useEffect, useState } from "react";
import { Typography, List, Tag, Empty, Calendar, message, Skeleton } from "antd";
import dayjs from "dayjs";
import { fetchUpcomingTodos } from "../api";

export default function Upcoming(props) {
  var [selectedDate, setSelectedDate] = useState(dayjs());
  var [todos, setTodos] = useState([]);
  var [loading, setLoading] = useState(false);
  var [msgApi, contextHolder] = message.useMessage();

  function toYYYYMMDD(d) {
    return d.format("YYYY-MM-DD");
  }

  async function loadUpcoming(d) {
    setLoading(true);
    try {
      var data = await fetchUpcomingTodos(toYYYYMMDD(d));
      console.log(data);
      setTodos(data);
    } catch (e) {
      msgApi.error("Failed to load upcoming todos");
      setTodos([]);
    } finally {
      setLoading(false);
    }
  }

  // initial load
  useEffect(function () {
    loadUpcoming(selectedDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onSelect(value) {
    setSelectedDate(value);
    loadUpcoming(value);
  }

  return (
    <div>
      {contextHolder}

      <Typography.Title level={4} style={{ marginTop: 0 }}>
        Upcoming
      </Typography.Title>

      <Calendar
        fullscreen={false}
        value={selectedDate}
        onSelect={onSelect}
      />

      <div style={{ marginTop: 12 }}>
        <Typography.Text type="secondary">
          Showing todos due on: {selectedDate.format("ddd, DD MMM YYYY")}
        </Typography.Text>
      </div>

      <div style={{ marginTop: 12 }}>
        {loading ? (
          <div>
            <Skeleton active />
            <Skeleton active />
          </div>
        ) : todos.length === 0 ? (
          <Empty description="No upcoming todos" />
        ) : (
          <List
            dataSource={todos}
            renderItem={function (item) {
              var d = item.due_date ? dayjs(item.due_date) : null;

              return (
                <List.Item>
                  <List.Item.Meta
                    title={
                      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <span style={{ textDecoration: item.is_completed ? "line-through" : "none" }}>
                          {item.title}
                        </span>
                        {item.tag ? <Tag>{item.tag}</Tag> : <Tag>untagged</Tag>}
                        {item.is_completed ? <Tag color="green">Done</Tag> : <Tag color="blue">Active</Tag>}
                      </div>
                    }
                    description={
                      d && d.isValid()
                        ? ("Due: " + d.format("ddd, DD MMM"))
                        : null
                    }
                  />
                </List.Item>
              );
            }}
          />
        )}
      </div>
    </div>
  );
}