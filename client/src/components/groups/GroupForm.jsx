import React from "react";
import {groupCategories, cap} from "../../constants";
import {Form, Field, Select} from "../common/Form";

export function GroupForm({ group, save }) {
  return (
    <Form onSubmit={(f) => save(Object.fromEntries(f))}>
      <Field
        label="Group name"
        name="name"
        defaultValue={group?.name}
        required
        maxLength={100}
      />
      <Field
        label="Description"
        name="description"
        defaultValue={group?.description}
        maxLength={500}
      />
      <Select
        label="Category"
        name="category"
        defaultValue={group?.category || "trip"}
      >
        {groupCategories.map((x) => (
          <option key={x} value={x}>
            {cap(x)}
          </option>
        ))}
      </Select>
    </Form>
  );
}
