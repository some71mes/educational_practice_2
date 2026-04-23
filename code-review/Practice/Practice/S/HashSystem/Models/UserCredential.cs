using System;

namespace HashSystem.Models
{
    /// <summary>
    /// Учётная запись пользователя: логин, хеш пароля, соль и т.д
    /// </summary>
    public class UserCredential
    {
        /// <summary>
        /// Имя пользователя
        /// </summary>
        public string Username { get; set; }

        /// <summary>
        /// Хеш пароля
        /// </summary>
        public string PasswordHash { get; set; }

        /// <summary>
        /// Соль, использованная при хешировании пароля
        /// </summary>
        public string Salt { get; set; }

        /// <summary>
        /// Алгоритм хеширования пароля
        /// </summary>
        public string Algorithm { get; set; }

        /// <summary>
        /// Дата создания учётной записи
        /// </summary>
        public DateTime CreatedAt { get; set; }

        /// <summary>
        /// Дата последнего успешного входа
        /// </summary>
        public DateTime? LastLoginAt { get; set; }

        /// <summary>
        /// Количество неудачных попыток входа подряд
        /// </summary>
        public int FailedAttempts { get; set; }

        /// <summary>
        /// Заблокирована ли учётная запись
        /// </summary>
        public bool IsLocked { get; set; }

        /// <summary>
        /// Создаёт нового пользователя с нулевыми попытками и без блокировки
        /// </summary>
        /// <param name="username">Логин</param>
        /// <param name="passwordHash">Хеш пароля</param>
        /// <param name="salt">Соль</param>
        /// <param name="algorithm">Алгоритм хеширования</param>
        public UserCredential(string username, string passwordHash,
                              string salt, string algorithm)
        {
            Username = username;
            PasswordHash = passwordHash;
            Salt = salt;
            Algorithm = algorithm;
            CreatedAt = DateTime.Now;
            FailedAttempts = 0;
            IsLocked = false;
        }

        /// <summary>
        /// Регистрирует очередную неудачную попытку входа
        /// Если попыток стало больше 5 — блокирует аккаунт
        /// </summary>
        public void RegisterFailedAttempt()
        {
            FailedAttempts++;
            if (FailedAttempts > 5)
                IsLocked = true;
        }

        /// <summary>
        /// Сбрасывает счётчик неудачных попыток и разблокирует аккаунт
        /// </summary>
        public void ResetFailedAttempts()
        {
            FailedAttempts = 0;
            IsLocked = false;
        }

        /// <summary>
        /// Краткая информация о пользователе для консоли
        /// </summary>
        /// <returns>Строка с логином, алгоритмом, статусом блокировки и числом попыток</returns>
        public override string ToString()
        {
            return $"[{Username}] алг: {Algorithm}, " +
                   $"заблокирован: {IsLocked}, " +
                   $"попыток: {FailedAttempts}";
        }
    }
}