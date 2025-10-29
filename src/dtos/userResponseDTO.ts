export interface UserResponseDTO {
  id: string;
  name: string | null;
  email: string;
  username: string | null;
  image: string | null;
}

export class UserSerializer {
  /**
   * Serializes a single user object to the standard response format
   */
  static serialize(user: any): UserResponseDTO {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      username: user.username,
      image: user.image,
    };
  }

  /**
   * Serializes an array of user objects
   */
  static serializeMany(users: any[]): UserResponseDTO[] {
    return users.map((user) => this.serialize(user));
  }

  /**
   * Serializes user with additional metadata (useful for auth responses)
   */
  static serializeWithToken(user: any, token: string): { user: UserResponseDTO; token: string } {
    return {
      user: this.serialize(user),
      token,
    };
  }

  /**
   * Serializes user for public profile (excludes sensitive data like email)
   */
  static serializePublic(user: any): Omit<UserResponseDTO, 'email'> {
    return {
      id: user.id,
      name: user.name,
      username: user.username,
      image: user.image,
    };
  }
}
