import { IsNotEmpty, IsString } from 'class-validator';

export class SignInRequestDTO {
  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}
