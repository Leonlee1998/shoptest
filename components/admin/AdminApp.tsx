"use client";

import { Admin, Resource } from "react-admin";
import { BrowserRouter } from "react-router-dom";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import PeopleIcon from "@mui/icons-material/People";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import ArticleIcon from "@mui/icons-material/Article";
import ImageIcon from "@mui/icons-material/Image";
import PageviewIcon from "@mui/icons-material/Pageview";
import CampaignIcon from "@mui/icons-material/Campaign";
import StorefrontIcon from "@mui/icons-material/Storefront";

import authProvider from "./authProvider";
import dataProvider from "./dataProvider";
import Dashboard from "./Dashboard";
import { AdminLayout, adminTheme } from "./AdminLayout";

import { ProductList, ProductEdit, ProductCreate, ProductShow } from "./resources/ProductResource";
import { OrderList, OrderShow, OrderEdit } from "./resources/OrderResource";
import { InventoryList, InventoryEdit } from "./resources/InventoryResource";
import {
  CouponList, CouponEdit, CouponCreate,
  PromotionList, PromotionEdit, PromotionCreate
} from "./resources/MarketingResource";
import {
  BlogPostList, BlogPostEdit, BlogPostCreate,
  BannerList, BannerEdit, BannerCreate,
  PageList, PageEdit, PageCreate
} from "./resources/CmsResource";

export default function AdminApp() {
  return (
    <BrowserRouter basename="/admin">
      <Admin
        dataProvider={dataProvider}
        authProvider={authProvider}
        dashboard={Dashboard}
        title="ShopAdmin"
        layout={AdminLayout}
        theme={adminTheme}
      >
      {/* ── 商品管理 ── */}
      <Resource
        name="products"
        icon={StorefrontIcon}
        options={{ label: "商品管理" }}
        list={ProductList}
        edit={ProductEdit}
        create={ProductCreate}
        show={ProductShow}
      />

      {/* ── 訂單管理 ── */}
      <Resource
        name="orders"
        icon={ShoppingCartIcon}
        options={{ label: "訂單管理" }}
        list={OrderList}
        show={OrderShow}
        edit={OrderEdit}
      />

      {/* ── 庫存管理 ── */}
      <Resource
        name="inventory"
        icon={StorefrontIcon}
        options={{ label: "庫存管理" }}
        list={InventoryList}
        edit={InventoryEdit}
      />

      {/* ── 行銷：優惠碼 ── */}
      <Resource
        name="coupons"
        icon={LocalOfferIcon}
        options={{ label: "優惠碼" }}
        list={CouponList}
        edit={CouponEdit}
        create={CouponCreate}
      />

      {/* ── 行銷：促銷活動 ── */}
      <Resource
        name="promotions"
        icon={CampaignIcon}
        options={{ label: "促銷活動" }}
        list={PromotionList}
        edit={PromotionEdit}
        create={PromotionCreate}
      />

      {/* ── CMS：部落格 ── */}
      <Resource
        name="blog-posts"
        icon={ArticleIcon}
        options={{ label: "部落格文章" }}
        list={BlogPostList}
        edit={BlogPostEdit}
        create={BlogPostCreate}
      />

      {/* ── CMS：橫幅 ── */}
      <Resource
        name="banners"
        icon={ImageIcon}
        options={{ label: "橫幅 Banner" }}
        list={BannerList}
        edit={BannerEdit}
        create={BannerCreate}
      />

      {/* ── CMS：靜態頁面 ── */}
      <Resource
        name="pages"
        icon={PageviewIcon}
        options={{ label: "靜態頁面" }}
        list={PageList}
        edit={PageEdit}
        create={PageCreate}
      />
    </Admin>
    </BrowserRouter>
  );
}
