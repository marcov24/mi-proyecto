export type IMenu = {
  id: string,
  name: string,
  code: string,
  path: string,
  icon: string | null,
  order: number,
  isActive: boolean,
  subMenu: IMenu[]
}