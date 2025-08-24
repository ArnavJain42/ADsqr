import { v4 as uuidv4 } from "uuid";
import dynamodb from "../config/dynamoDb.js";

const tableName = "intrested_people";

export const saveInterestedPerson = async (req, res) => {
  try {
    const { company, email, firstName, lastName, goals, monthlyAdSpend } =
      req.body;

    if (!email || !firstName || !lastName) {
      throw new Error("Email, first name, and last name are required");
    }

    //check if the email already exists
    const queryParams = {
      TableName: tableName,
      IndexName: "email-index",
      KeyConditionExpression: "email = :email",
      ExpressionAttributeValues: {
        ":email": email,
      },
    };

    const existing = await dynamodb.query(queryParams).promise();
    if (existing.Items && existing.Items.length > 0) {
      return res.status(400).json({
        message: "This email is already registered",
      });
    }

    const item = {
      id: uuidv4(),
      company,
      email,
      firstName,
      lastName,
      goals,
      monthlyAdSpend,
      createdAt: new Date().toISOString(),
    };
    const params = {
      TableName: tableName,
      Item: item,
    };

    await dynamodb.put(params).promise();
    res.status(200).json({
      message: "Interested person saved successfully",
      data: item,
    });
  } catch (error) {
    console.error("Message:", error.message);
    console.error("Stack Trace:", error.stack);
    res.status(500).json({ message: "Internal server Error" });
  }
};
