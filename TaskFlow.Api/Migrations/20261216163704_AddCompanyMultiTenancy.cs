
using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TaskFlow.Api.Migrations
{
    public partial class AddCompanyMultiTenancy : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // 1. Create Company Table
            migrationBuilder.CreateTable(
                name: "Company",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),

                    Name = table.Column<string>(
                        type: "nvarchar(200)",
                        maxLength: 200,
                        nullable: false),

                    CreatedAt = table.Column<DateTime>(
                        type: "datetime2",
                        nullable: false),

                    UpdatedAt = table.Column<DateTime>(
                        type: "datetime2",
                        nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Company", x => x.Id);
                });

            // 2. Create Default Company
            migrationBuilder.Sql(@"
                INSERT INTO [Company] ([Name], [CreatedAt], [UpdatedAt])
                VALUES ('Default Company', SYSUTCDATETIME(), NULL);
            ");

            // 3. Add Nullable CompanyId to Users
            migrationBuilder.AddColumn<int>(
                name: "CompanyId",
                table: "Users",
                type: "int",
                nullable: true);

            // 4. Add Nullable CompanyId to Projects
            migrationBuilder.AddColumn<int>(
                name: "CompanyId",
                table: "Projects",
                type: "int",
                nullable: true);

            // 5. Backfill Existing Users
            migrationBuilder.Sql(@"
                UPDATE [Users]
                SET [CompanyId] = (
                    SELECT TOP (1) [Id]
                    FROM [Company]
                    ORDER BY [Id]
                );
            ");

            // 6. Backfill Existing Projects
            migrationBuilder.Sql(@"
                UPDATE [Projects]
                SET [CompanyId] = (
                    SELECT TOP (1) [Id]
                    FROM [Company]
                    ORDER BY [Id]
                );
            ");

            // 7. Make CompanyId Required in Users
            migrationBuilder.AlterColumn<int>(
                name: "CompanyId",
                table: "Users",
                type: "int",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            // 8. Make CompanyId Required in Projects
            migrationBuilder.AlterColumn<int>(
                name: "CompanyId",
                table: "Projects",
                type: "int",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            // 9. Create Indexes
            migrationBuilder.CreateIndex(
                name: "IX_Users_CompanyId",
                table: "Users",
                column: "CompanyId");

            migrationBuilder.CreateIndex(
                name: "IX_Projects_CompanyId",
                table: "Projects",
                column: "CompanyId");

            // 10. Add Foreign Keys
            migrationBuilder.AddForeignKey(
                name: "FK_Users_Company_CompanyId",
                table: "Users",
                column: "CompanyId",
                principalTable: "Company",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Projects_Company_CompanyId",
                table: "Projects",
                column: "CompanyId",
                principalTable: "Company",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Projects_Company_CompanyId",
                table: "Projects");

            migrationBuilder.DropForeignKey(
                name: "FK_Users_Company_CompanyId",
                table: "Users");

            migrationBuilder.DropIndex(
                name: "IX_Projects_CompanyId",
                table: "Projects");

            migrationBuilder.DropIndex(
                name: "IX_Users_CompanyId",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "CompanyId",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "CompanyId",
                table: "Users");

            migrationBuilder.DropTable(
                name: "Company");
        }
    }
}
