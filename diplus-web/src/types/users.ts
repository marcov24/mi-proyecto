import type { IMenu } from "./menu";

export type IUser = {
  id: string,
  firstName: string,
  lastName: string,
  password: string,
  email: string,
  isActive: boolean,
  companyId: string,
  company: {
    id: string,
    name: string,
  },
  role: {
    id: string,
    name: string,
    slug: string
  },
  createdAt: string,
  updatedAt: string,
}

export type AuthUser = {
  email: string,
  firstName: string,
  lastName: string,
  id: string,
  isActive: boolean,
  companyId: string,
  role: {
    id: string,
    name: string,
    slug: string,
    canRead: boolean,
    canCreate: boolean,
    canUpdate: boolean,
    canDelete: boolean,
    isActive: boolean
  },
  company: {
      name: string
  },
  menus: IMenu[]
}