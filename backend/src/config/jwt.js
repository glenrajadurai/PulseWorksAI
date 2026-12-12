import jwt from "jsonwebtoken";

const JWT_ISSUER = "pulseworks-api";
const JWT_AUDIENCE = "pulseworks-client";

export const validateJwtSecret = () => {
    const secret = process.env.JWT_SECRET;
    if (!secret || Buffer.byteLength(secret) < 32) {
        throw new Error("JWT_SECRET must be configured with at least 32 bytes.");
    }
    return secret;
};

export const signToken = (payload) => jwt.sign(payload, validateJwtSecret(), {
    algorithm: "HS256",
    audience: JWT_AUDIENCE,
    expiresIn: "1d",
    issuer: JWT_ISSUER
});

export const verifyToken = (token) => jwt.verify(token, validateJwtSecret(), {
    algorithms: ["HS256"],
    audience: JWT_AUDIENCE,
    issuer: JWT_ISSUER
});
